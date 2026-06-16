import hashlib
import logging
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template
from bs4 import BeautifulSoup

# Initialize logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def get_hash(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()

def fetch_and_parse_feed():
    logger.info(f"Fetching BigQuery release notes from {FEED_URL}")
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    response = requests.get(FEED_URL, headers=headers, timeout=15)
    response.raise_for_status()
    
    root = ET.fromstring(response.content)
    ns = "{http://www.w3.org/2005/Atom}"
    
    parsed_updates = []
    
    for entry in root.findall(f"{ns}entry"):
        date_str = entry.find(f"{ns}title").text or "Unknown Date"
        updated_str = entry.find(f"{ns}updated").text or ""
        
        link_el = entry.find(f"{ns}link")
        link = link_el.attrib.get('href') if link_el is not None else "https://cloud.google.com/bigquery/docs/release-notes"
        
        content_el = entry.find(f"{ns}content")
        if content_el is None or not content_el.text:
            continue
            
        content_html = content_el.text
        soup = BeautifulSoup(content_html, 'html.parser')
        
        current_category = "General"
        current_html_parts = []
        
        def save_update(category, html_parts):
            raw_html = "".join(str(x) for x in html_parts).strip()
            if not raw_html:
                return
            
            # Clean up raw text for tweeting and searching
            text_soup = BeautifulSoup(raw_html, 'html.parser')
            raw_text = text_soup.get_text(separator=" ").strip()
            
            # Generate a unique stable ID
            unique_str = f"{date_str}_{category}_{raw_text[:200]}"
            update_id = get_hash(unique_str)
            
            parsed_updates.append({
                'id': update_id,
                'date': date_str,
                'updated': updated_str,
                'link': link,
                'category': category.strip(),
                'content': raw_html,
                'raw_text': raw_text
            })
            
        for child in soup.contents:
            if child.name == 'h3':
                if current_html_parts:
                    save_update(current_category, current_html_parts)
                    current_html_parts = []
                current_category = child.get_text().strip()
            else:
                current_html_parts.append(child)
                
        if current_html_parts:
            save_update(current_category, current_html_parts)
            
    return parsed_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases')
def releases():
    try:
        updates = fetch_and_parse_feed()
        return jsonify({
            'success': True,
            'count': len(updates),
            'updates': updates
        })
    except Exception as e:
        logger.exception("Failed to fetch or parse release notes")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
