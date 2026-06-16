import re
import xml.etree.ElementTree as ET
import requests
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def parse_release_notes(xml_content):
    """
    Parses the BigQuery Atom XML feed content.
    Extracts updates from each entry, splitting them by h3 tags (Feature, Issue, Change, etc.)
    """
    try:
        # ET handles namespaces. The feed default namespace is http://www.w3.org/2005/Atom
        root = ET.fromstring(xml_content)
    except Exception as e:
        print(f"XML Parsing Error: {e}")
        return []
    
    # Namespace dictionary for Atom
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    parsed_notes = []
    
    # Iterate over all entries in the feed
    for entry in root.findall('atom:entry', ns):
        title_elem = entry.find('atom:title', ns)
        date_str = title_elem.text.strip() if title_elem is not None and title_elem.text else "Unknown Date"
        
        updated_elem = entry.find('atom:updated', ns)
        updated_str = updated_elem.text.strip() if updated_elem is not None and updated_elem.text else ""
        
        link_elem = entry.find("atom:link[@rel='alternate']", ns)
        link_href = link_elem.attrib.get('href') if link_elem is not None else "https://cloud.google.com/bigquery/docs/release-notes"
        
        content_elem = entry.find('atom:content', ns)
        if content_elem is None or not content_elem.text:
            continue
            
        html_content = content_elem.text.strip()
        
        # Each entry can contain multiple updates separated by <h3>[Type]</h3>
        # We use regex to find all matches of <h3>[Type]</h3> followed by the description HTML
        # regex matches: <h3>Category</h3>Content
        # Using lookahead (?=<h3>|$) to capture content up to the next <h3> or the end of the string
        pattern = r'<h3>(.*?)</h3>(.*?)(?=<h3>|$)'
        matches = re.findall(pattern, html_content, re.DOTALL)
        
        for idx, (note_type, note_html) in enumerate(matches):
            note_type = note_type.strip()
            note_html = note_html.strip()
            
            # Create a clean text description for tweeting (strip HTML tags)
            clean_text = re.sub(r'<[^>]+>', '', note_html)
            # Normalize whitespace
            clean_text = ' '.join(clean_text.split())
            
            # Generate a unique ID based on date, type, and index
            # E.g., "June_15_2026_Feature_0"
            date_slug = re.sub(r'[^a-zA-Z0-9]', '_', date_str)
            note_id = f"{date_slug}_{note_type.lower()}_{idx}"
            
            # Build specific anchor link if available
            anchor_name = date_str.replace(' ', '_').replace(',', '')
            specific_link = f"https://cloud.google.com/bigquery/docs/release-notes#{anchor_name}"
            
            parsed_notes.append({
                'id': note_id,
                'date': date_str,
                'updated': updated_str,
                'type': note_type,
                'html': note_html,
                'text': clean_text,
                'link': specific_link
            })
            
    return parsed_notes

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/notes')
def get_notes():
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    
    try:
        # Fetch the live XML feed
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
        response = requests.get(FEED_URL, headers=headers, timeout=10)
        
        if response.status_code != 200:
            return jsonify({
                'error': f'Failed to fetch feed from Google. Status code: {response.status_code}'
            }), 500
            
        xml_content = response.content
        notes = parse_release_notes(xml_content)
        
        return jsonify({
            'success': True,
            'notes': notes,
            'count': len(notes)
        })
        
    except Exception as e:
        return jsonify({
            'error': f'An error occurred: {str(e)}'
        }), 500

if __name__ == '__main__':
    # Run Flask server locally on port 5000
    app.run(debug=True, port=5000)
