// State Management
let updatesState = [];
let filteredState = [];
let selectedId = null;
let currentCategory = 'all';
let searchQuery = '';

// DOM Elements
const refreshBtn = document.getElementById('refreshBtn');
const refreshIcon = document.getElementById('refreshIcon');
const exportBtn = document.getElementById('exportBtn');
const themeToggle = document.getElementById('themeToggle');
const searchInput = document.getElementById('searchInput');
const filterPills = document.getElementById('filterPills');
const cardsList = document.getElementById('cardsList');
const shimmerLoaders = document.getElementById('shimmerLoaders');

const detailPanel = document.getElementById('detailPanel');
const emptyDetailState = document.getElementById('emptyDetailState');
const detailContent = document.getElementById('detailContent');
const detailCategory = document.getElementById('detailCategory');
const detailDate = document.getElementById('detailDate');
const detailTitle = document.getElementById('detailTitle');
const detailSourceLink = document.getElementById('detailSourceLink');
const detailBody = document.getElementById('detailBody');

const tweetTextarea = document.getElementById('tweetTextarea');
const charCounter = document.getElementById('charCounter');
const tweetBtn = document.getElementById('tweetBtn');

const toast = document.getElementById('toast');
const toastIcon = document.getElementById('toastIcon');
const toastMsg = document.getElementById('toastMsg');

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    fetchReleases();
    setupEventListeners();
});

// Setup Events
function setupEventListeners() {
    refreshBtn.addEventListener('click', fetchReleases);

    // Export CSV
    exportBtn.addEventListener('click', exportToCSV);

    // Theme Toggle
    themeToggle.addEventListener('click', () => {
        const html = document.documentElement;
        const isLight = html.getAttribute('data-theme') === 'light';
        if (isLight) {
            html.removeAttribute('data-theme');
            localStorage.setItem('theme', 'dark');
        } else {
            html.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        }
    });
    
    // Search Filter
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        applyFilters();
    });

    // Category Pill Filters
    filterPills.addEventListener('click', (e) => {
        const pill = e.target.closest('.filter-pill');
        if (!pill) return;

        // Remove active class from all and add to clicked
        document.querySelectorAll('.filter-pill').forEach(btn => btn.classList.remove('active'));
        pill.classList.add('active');

        currentCategory = pill.dataset.category;
        applyFilters();
    });

    // Tweet Input Counter
    tweetTextarea.addEventListener('input', () => {
        updateCharCount();
    });

    // Send Tweet
    tweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value.trim();
        if (!text) return;
        
        const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(tweetUrl, '_blank', 'noopener,noreferrer');
        showToast('Redirecting to X/Twitter...', 'success');
    });
}

// Fetch Release Notes
async function fetchReleases() {
    try {
        setLoadingState(true);
        const response = await fetch('/api/releases');
        const data = await response.json();
        
        if (data.success) {
            updatesState = data.updates;
            applyFilters();
            showToast(`Loaded ${data.count} release updates.`, 'success');
        } else {
            throw new Error(data.error || 'Server returned failure status');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        showToast(`Failed to load release notes: ${error.message}`, 'error');
        renderEmptyState('Error loading release notes. Please click Refresh to try again.');
    } finally {
        setLoadingState(false);
    }
}

// Set Loading UI States
function setLoadingState(isLoading) {
    if (isLoading) {
        refreshIcon.classList.add('spinner');
        refreshBtn.disabled = true;
        shimmerLoaders.style.display = 'block';
        
        // Remove existing cards while loading
        const cards = cardsList.querySelectorAll('.release-card:not(.shimmer-card)');
        cards.forEach(c => c.remove());
    } else {
        refreshIcon.classList.remove('spinner');
        refreshBtn.disabled = false;
        shimmerLoaders.style.display = 'none';
    }
}

// Filters logic
function applyFilters() {
    filteredState = updatesState.filter(item => {
        // Category Filter
        const categoryMatch = currentCategory === 'all' || 
            item.category.toLowerCase() === currentCategory.toLowerCase();
            
        // Search Filter (Search in date, category, title or content text)
        const contentText = item.raw_text.toLowerCase();
        const categoryText = item.category.toLowerCase();
        const dateText = item.date.toLowerCase();
        
        // Find titles/headers in HTML if possible. If not, search content
        const searchMatch = !searchQuery || 
            contentText.includes(searchQuery) || 
            categoryText.includes(searchQuery) ||
            dateText.includes(searchQuery);
            
        return categoryMatch && searchMatch;
    });
    
    renderCards();
}

// Render list of cards
function renderCards() {
    // Save current selection ID if it still exists in the filtered results
    const stillExists = filteredState.some(item => item.id === selectedId);
    if (!stillExists) {
        closeDetailView();
    }
    
    // Remove existing non-shimmer cards
    const cards = cardsList.querySelectorAll('.release-card:not(.shimmer-card)');
    cards.forEach(c => c.remove());
    
    if (filteredState.length === 0) {
        renderEmptyState('No release notes match your criteria.');
        return;
    }
    
    filteredState.forEach(item => {
        const card = document.createElement('div');
        card.className = `release-card ${item.id === selectedId ? 'active' : ''}`;
        card.dataset.id = item.id;
        
        // Format category text nicely
        const catClass = getCategoryClass(item.category);
        
        // Create excerpt
        let excerpt = item.raw_text;
        if (excerpt.length > 150) {
            excerpt = excerpt.substring(0, 147) + '...';
        }
        
        // Set HTML content
        card.innerHTML = `
            <div class="card-meta">
                <span class="category-badge ${catClass}">${item.category}</span>
                <div class="card-meta-right">
                    <span class="date-badge">${item.date}</span>
                    <button class="card-copy-btn" title="Copy to clipboard" data-id="${item.id}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                    </button>
                </div>
            </div>
            <div class="card-title-text">${getCleanTitleSnippet(item.raw_text)}</div>
            <div class="card-excerpt">${excerpt}</div>
        `;
        
        card.addEventListener('click', () => {
            selectCard(item.id);
        });

        // Copy button — stop propagation so it doesn't also select the card
        const copyBtn = card.querySelector('.card-copy-btn');
        copyBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            copyToClipboard(item.id);
        });
        
        cardsList.appendChild(card);
    });
}

// Helper to get category-specific badge classes
function getCategoryClass(category) {
    const cat = category.toLowerCase();
    if (cat.includes('feature') || cat.includes('new')) return 'feature';
    if (cat.includes('deprecat')) return 'deprecation';
    if (cat.includes('chang') || cat.includes('updat')) return 'changed';
    if (cat.includes('fix') || cat.includes('bug')) return 'bug_fix';
    return 'general';
}

// Grab the first line/phrase of the raw text as a subtitle/title snippet
function getCleanTitleSnippet(rawText) {
    const lines = rawText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length > 0) {
        let line = lines[0];
        // Strip out starting bullet characters if any
        line = line.replace(/^[*\-\s•]+/, '');
        if (line.length > 80) {
            return line.substring(0, 77) + '...';
        }
        return line;
    }
    return 'BigQuery Update';
}

// Render empty state placeholder in list
function renderEmptyState(message) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'empty-state';
    emptyEl.style.padding = '2rem 1rem';
    emptyEl.innerHTML = `
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <p style="margin-top: 0.75rem; font-size: 0.85rem;">${message}</p>
    `;
    // Append or replace cards List
    cardsList.appendChild(emptyEl);
}

// Select a release card to view details
function selectCard(id) {
    selectedId = id;
    
    // Toggle active class in UI cards
    document.querySelectorAll('.release-card').forEach(card => {
        if (card.dataset.id === id) {
            card.classList.add('active');
        } else {
            card.classList.remove('active');
        }
    });
    
    const update = updatesState.find(item => item.id === id);
    if (!update) return;
    
    // Hide empty detail view, show detail contents
    emptyDetailState.style.display = 'none';
    detailContent.style.display = 'flex';
    
    // Populate detailed fields
    detailDate.textContent = update.date;
    detailCategory.textContent = update.category;
    
    // Set class lists for badge colors
    detailCategory.className = `category-badge ${getCategoryClass(update.category)}`;
    
    const titleSnippet = getCleanTitleSnippet(update.raw_text);
    detailTitle.textContent = titleSnippet;
    
    detailSourceLink.href = update.link;
    detailBody.innerHTML = update.content;
    
    // Prefill Tweet Composer
    prefillTweetComposer(update, titleSnippet);
}

// Close detail panel
function closeDetailView() {
    selectedId = null;
    emptyDetailState.style.display = 'flex';
    detailContent.style.display = 'none';
}

// Compose Prefilled Tweet
function prefillTweetComposer(update, title) {
    // Template:
    // 📢 BigQuery [Category]: [TruncatedTitle]
    // 
    // Original notes: [Link]
    // #BigQuery #GCP
    
    const hashtagText = "\n\n#BigQuery #GCP";
    const notesIntro = "\nOriginal notes: ";
    
    // Twitter counts URL as exactly 23 characters.
    // Calculate total overhead characters:
    // Header (📢 BigQuery [Category]: ) + Notes Intro + Link (23) + Hashtags
    const header = `📢 BigQuery ${update.category}: `;
    const linkLength = 23;
    const staticTextLength = header.length + notesIntro.length + linkLength + hashtagText.length;
    
    // Max characters remaining for title
    const maxTitleLength = 280 - staticTextLength;
    
    let tweetTitle = title;
    if (tweetTitle.length > maxTitleLength) {
        tweetTitle = tweetTitle.substring(0, maxTitleLength - 3) + "...";
    }
    
    const composedTweet = `${header}${tweetTitle}${notesIntro}${update.link}${hashtagText}`;
    tweetTextarea.value = composedTweet;
    
    updateCharCount();
}

// Update Twitter character count UI
function updateCharCount() {
    const text = tweetTextarea.value;
    
    // Correctly compute length by counting URLs as 23 characters
    const urlRegex = /https?:\/\/[^\s]+/g;
    let urlMatches = text.match(urlRegex) || [];
    
    let calculatedLength = text.replace(urlRegex, "").length;
    calculatedLength += (urlMatches.length * 23);
    
    charCounter.textContent = `${calculatedLength} / 280`;
    
    // UI warnings for length limits
    if (calculatedLength > 280) {
        charCounter.className = 'char-counter danger';
        tweetBtn.disabled = true;
    } else if (calculatedLength > 250) {
        charCounter.className = 'char-counter warning';
        tweetBtn.disabled = false;
    } else {
        charCounter.className = 'char-counter';
        tweetBtn.disabled = false;
    }
}

// Copy a release note's text to the clipboard
function copyToClipboard(id) {
    const update = updatesState.find(item => item.id === id);
    if (!update) return;

    const textToCopy = `[${update.category}] ${update.date}\n\n${update.raw_text}\n\nSource: ${update.link}`;

    navigator.clipboard.writeText(textToCopy).then(() => {
        // Flash the button icon to a checkmark
        const btn = document.querySelector(`.card-copy-btn[data-id="${id}"]`);
        if (btn) {
            btn.innerHTML = `
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>`;
            btn.style.color = 'var(--primary)';
            setTimeout(() => {
                btn.innerHTML = `
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                    </svg>`;
                btn.style.color = '';
            }, 2000);
        }
        showToast('Copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Failed to copy. Please try again.', 'error');
    });
}

// Export filtered results to a CSV file
function exportToCSV() {
    if (filteredState.length === 0) {
        showToast('Nothing to export. Try changing your filters.', 'error');
        return;
    }

    // Escape a single CSV cell value
    const escapeCell = (val) => `"${String(val).replace(/"/g, '""').replace(/\n/g, ' ').trim()}"`;

    const headers = ['Date', 'Category', 'Content', 'Link'];
    const rows = filteredState.map(item => [
        escapeCell(item.date),
        escapeCell(item.category),
        escapeCell(item.raw_text),
        escapeCell(item.link)
    ]);

    const csvContent = [
        headers.map(escapeCell).join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bigquery-releases-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showToast(`Exported ${filteredState.length} entries to CSV.`, 'success');
}

// Show Alert Toasts
function showToast(message, type = 'success') {
    toastMsg.textContent = message;
    
    // Setup Icon based on type
    if (type === 'success') {
        toast.style.borderColor = 'var(--primary)';
        toastIcon.innerHTML = `
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" stroke="var(--primary)"></path>
            <polyline points="22 4 12 14.01 9 11.01" stroke="var(--primary)"></polyline>
        `;
    } else {
        toast.style.borderColor = 'var(--color-deprecation)';
        toastIcon.innerHTML = `
            <circle cx="12" cy="12" r="10" stroke="var(--color-deprecation)"></circle>
            <line x1="12" y1="8" x2="12" y2="12" stroke="var(--color-deprecation)"></line>
            <line x1="12" y1="16" x2="12.01" y2="16" stroke="var(--color-deprecation)"></line>
        `;
    }
    
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 4000);
}
