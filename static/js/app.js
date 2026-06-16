// BigQuery Release Notes Hub - Frontend Logic

document.addEventListener('DOMContentLoaded', () => {
    // Application State
    let allNotes = [];
    let filteredNotes = [];
    let selectedNotes = new Set();
    let currentFilter = 'all';
    let searchQuery = '';
    
    // DOM Elements
    const refreshBtn = document.getElementById('refresh-btn');
    const refreshIcon = refreshBtn.querySelector('.spinner-icon');
    const lastUpdatedText = document.getElementById('last-updated-text');
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search-btn');
    const filterTabsContainer = document.getElementById('filter-tabs-container');
    const notesGrid = document.getElementById('notes-grid');
    const skeletonGrid = document.getElementById('skeleton-grid');
    const emptyState = document.getElementById('empty-state');
    
    // Stats elements
    const statTotal = document.getElementById('stat-total');
    const statFeature = document.getElementById('stat-feature');
    const statBreaking = document.getElementById('stat-breaking');
    const statOther = document.getElementById('stat-other');
    
    // Floating selection bar elements
    const floatingBar = document.getElementById('floating-bar');
    const selectionCount = document.getElementById('selection-count');
    const clearSelectionBtn = document.getElementById('clear-selection-btn');
    const tweetBulkBtn = document.getElementById('tweet-bulk-btn');
    
    // Modal elements
    const tweetModal = document.getElementById('tweet-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const tweetTextarea = document.getElementById('tweet-textarea');
    const charCountText = document.getElementById('char-count-text');
    const charProgressRing = document.getElementById('char-progress');
    const charWarning = document.getElementById('char-warning');
    const tweetPreviewText = document.getElementById('tweet-preview-text');
    const copyTweetBtn = document.getElementById('copy-tweet-btn');
    const postTweetBtn = document.getElementById('post-tweet-btn');
    const toast = document.getElementById('toast-notification');
    
    // Theme Toggle Elements
    const themeToggleBtn = document.getElementById('theme-toggle');
    const sunIcon = themeToggleBtn.querySelector('.sun-icon');
    const moonIcon = themeToggleBtn.querySelector('.moon-icon');
    
    // Theme helper
    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        if (theme === 'light') {
            sunIcon.style.display = 'none';
            moonIcon.style.display = 'block';
        } else {
            sunIcon.style.display = 'block';
            moonIcon.style.display = 'none';
        }
    }
    
    // Theme initialization
    const currentTheme = localStorage.getItem('theme') || 'dark';
    applyTheme(currentTheme);
    
    // Initialize application
    fetchNotes(false);
    
    // --- Event Listeners ---
    
    // Theme toggle click
    themeToggleBtn.addEventListener('click', () => {
        const activeTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        const newTheme = activeTheme === 'dark' ? 'light' : 'dark';
        applyTheme(newTheme);
    });
    
    // Refresh button
    refreshBtn.addEventListener('click', () => {
        fetchNotes(true);
    });
    
    // Search input
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase().trim();
        if (searchQuery.length > 0) {
            clearSearchBtn.style.display = 'flex';
        } else {
            clearSearchBtn.style.display = 'none';
        }
        applyFiltersAndSearch();
    });
    
    // Clear search
    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchQuery = '';
        clearSearchBtn.style.display = 'none';
        applyFiltersAndSearch();
        searchInput.focus();
    });
    
    // Filter tabs
    filterTabsContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('filter-tab')) {
            // Update active class
            document.querySelectorAll('.filter-tab').forEach(tab => tab.classList.remove('active'));
            e.target.classList.add('active');
            
            currentFilter = e.target.dataset.filter;
            applyFiltersAndSearch();
        }
    });
    
    // Clear Selection
    clearSelectionBtn.addEventListener('click', () => {
        selectedNotes.clear();
        updateSelectionUI();
    });
    
    // Bulk Tweet action
    tweetBulkBtn.addEventListener('click', () => {
        if (selectedNotes.size === 0) return;
        const selectedList = allNotes.filter(n => selectedNotes.has(n.id));
        openTweetComposer(generateBulkTweetText(selectedList));
    });
    
    // Close Modal
    closeModalBtn.addEventListener('click', closeTweetModal);
    tweetModal.addEventListener('click', (e) => {
        if (e.target === tweetModal) closeTweetModal();
    });
    
    // Textarea typing in Tweet Composer
    tweetTextarea.addEventListener('input', () => {
        const text = tweetTextarea.value;
        updateTweetComposerStats(text);
    });
    
    // Copy Tweet to Clipboard
    copyTweetBtn.addEventListener('click', () => {
        navigator.clipboard.writeText(tweetTextarea.value).then(() => {
            showToast('Copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy: ', err);
            showToast('Failed to copy text', true);
        });
    });
    
    // Post Tweet to X / Twitter
    postTweetBtn.addEventListener('click', () => {
        const text = tweetTextarea.value;
        const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
        window.open(url, '_blank', 'width=600,height=400,resizable=yes');
    });
    
    // Esc key to close modal
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && tweetModal.classList.contains('active')) {
            closeTweetModal();
        }
    });

    
    // --- Core Functions ---
    
    // Fetch release notes from backend API
    function fetchNotes(force = false) {
        // Show loading state
        setLoadingState(true);
        
        let url = '/api/notes';
        if (force) {
            url += '?refresh=true';
            refreshIcon.classList.add('spinning');
            refreshBtn.disabled = true;
        }
        
        fetch(url)
            .then(res => res.json())
            .then(data => {
                if (data.success && data.notes) {
                    allNotes = data.notes;
                    
                    // Clear selected notes that are no longer in the feed (if any)
                    const validIds = new Set(allNotes.map(n => n.id));
                    selectedNotes = new Set([...selectedNotes].filter(id => validIds.has(id)));
                    
                    // Update last updated timestamp
                    updateTimestamp();
                    
                    // Render UI
                    applyFiltersAndSearch();
                    updateStats();
                    updateSelectionUI();
                } else {
                    console.error('Error fetching release notes: ', data.error);
                    showToast(data.error || 'Failed to fetch release notes', true);
                }
            })
            .catch(err => {
                console.error('Network error fetching notes: ', err);
                showToast('Failed to connect to server', true);
            })
            .finally(() => {
                setLoadingState(false);
                if (force) {
                    refreshIcon.classList.remove('spinning');
                    refreshBtn.disabled = false;
                }
            });
    }
    
    // Set view loading state
    function setLoadingState(isLoading) {
        if (isLoading) {
            skeletonGrid.style.display = 'grid';
            notesGrid.style.display = 'none';
            emptyState.style.display = 'none';
        } else {
            skeletonGrid.style.display = 'none';
            notesGrid.style.display = 'grid';
        }
    }
    
    // Update the visual timestamp
    function updateTimestamp() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        lastUpdatedText.textContent = `Updated at ${timeStr}`;
    }
    
    // Update Stats panel counters
    function updateStats() {
        const counts = {
            total: allNotes.length,
            feature: 0,
            breaking: 0, // Breaking + Issue
            other: 0    // Changes + Announcement + Unknown
        };
        
        allNotes.forEach(note => {
            const cat = note.type.toLowerCase();
            if (cat.includes('feature')) {
                counts.feature++;
            } else if (cat.includes('breaking') || cat.includes('issue')) {
                counts.breaking++;
            } else {
                counts.other++;
            }
        });
        
        // Populate DOM elements
        statTotal.textContent = counts.total;
        statFeature.textContent = counts.feature;
        statBreaking.textContent = counts.breaking;
        statOther.textContent = counts.other;
    }
    
    // Update matching counts on filter tabs based on search query
    function updateFilterCounts() {
        const counts = {
            all: 0,
            feature: 0,
            issue: 0,
            change: 0,
            breaking: 0,
            announcement: 0
        };
        
        allNotes.forEach(note => {
            let matchesSearch = true;
            if (searchQuery) {
                matchesSearch = note.date.toLowerCase().includes(searchQuery) ||
                                note.type.toLowerCase().includes(searchQuery) ||
                                note.text.toLowerCase().includes(searchQuery);
            }
            
            if (matchesSearch) {
                counts.all++;
                const noteCat = note.type.toLowerCase();
                if (noteCat.includes('feature')) counts.feature++;
                else if (noteCat.includes('issue')) counts.issue++;
                else if (noteCat.includes('change')) counts.change++;
                else if (noteCat.includes('breaking')) counts.breaking++;
                else if (noteCat.includes('announcement')) counts.announcement++;
            }
        });
        
        // Update DOM buttons with badges
        document.querySelectorAll('.filter-tab').forEach(tab => {
            const filterType = tab.dataset.filter;
            const countVal = counts[filterType] || 0;
            
            let countSpan = tab.querySelector('.filter-count');
            if (!countSpan) {
                countSpan = document.createElement('span');
                countSpan.className = 'filter-count';
                tab.appendChild(countSpan);
            }
            countSpan.textContent = countVal;
        });
    }

    // Safe DOM traversal text highlighting helper
    function highlightText(html, query) {
        if (!query) return html;
        
        // Use a temporary div to parse HTML structure safely
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        function escapeRegExp(string) {
            return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
        
        function traverse(node) {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent;
                const regex = new RegExp(`(${escapeRegExp(query)})`, 'gi');
                if (regex.test(text)) {
                    const span = document.createElement('span');
                    span.innerHTML = text.replace(regex, '<mark class="highlight">$1</mark>');
                    node.parentNode.replaceChild(span, node);
                }
            } else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'SCRIPT' && node.tagName !== 'STYLE') {
                const children = Array.from(node.childNodes);
                children.forEach(traverse);
            }
        }
        
        traverse(tempDiv);
        return tempDiv.innerHTML;
    }

    // Filter and search logic
    function applyFiltersAndSearch() {
        // Update counts dynamically
        updateFilterCounts();

        filteredNotes = allNotes.filter(note => {
            // Category filter
            const noteCat = note.type.toLowerCase();
            let matchesCategory = false;
            
            if (currentFilter === 'all') {
                matchesCategory = true;
            } else if (currentFilter === 'feature' && noteCat.includes('feature')) {
                matchesCategory = true;
            } else if (currentFilter === 'issue' && noteCat.includes('issue')) {
                matchesCategory = true;
            } else if (currentFilter === 'change' && noteCat.includes('change')) {
                matchesCategory = true;
            } else if (currentFilter === 'breaking' && noteCat.includes('breaking')) {
                matchesCategory = true;
            } else if (currentFilter === 'announcement' && noteCat.includes('announcement')) {
                matchesCategory = true;
            }
            
            // Search text match (searches date, type, and description text)
            let matchesSearch = true;
            if (searchQuery) {
                matchesSearch = note.date.toLowerCase().includes(searchQuery) ||
                                note.type.toLowerCase().includes(searchQuery) ||
                                note.text.toLowerCase().includes(searchQuery);
            }
            
            return matchesCategory && matchesSearch;
        });
        
        renderNotes();
    }
    
    // Render the cards in the grid
    function renderNotes() {
        notesGrid.innerHTML = '';
        
        if (filteredNotes.length === 0) {
            notesGrid.style.display = 'none';
            emptyState.style.display = 'flex';
            return;
        }
        
        emptyState.style.display = 'none';
        notesGrid.style.display = 'grid';
        
        filteredNotes.forEach((note, index) => {
            const card = document.createElement('article');
            card.className = `note-card ${selectedNotes.has(note.id) ? 'selected' : ''}`;
            
            // Map type to category attribute for top line styling
            const typeLower = note.type.toLowerCase();
            let catAttr = 'unknown';
            if (typeLower.includes('feature')) catAttr = 'feature';
            else if (typeLower.includes('issue')) catAttr = 'issue';
            else if (typeLower.includes('change')) catAttr = 'change';
            else if (typeLower.includes('breaking')) catAttr = 'breaking';
            else if (typeLower.includes('announcement')) catAttr = 'announcement';
            
            card.dataset.id = note.id;
            card.dataset.category = catAttr;
            
            // Stagger animation delay using inline custom property
            card.style.setProperty('--card-index', index);
            card.style.animation = `fade-in-up 0.4s ease forwards`;
            card.style.animationDelay = `${Math.min(index * 0.05, 0.6)}s`;
            card.style.opacity = 0; // Starts hidden, animated in
            
            // Create Badge classes
            const badgeClass = `badge badge-${catAttr}`;
            
            // Highlight matching search terms in type, date, and description content
            const highlightedType = highlightText(note.type, searchQuery);
            const highlightedDate = highlightText(note.date, searchQuery);
            const highlightedHtml = highlightText(note.html, searchQuery);
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="card-meta">
                        <span class="${badgeClass}">${highlightedType}</span>
                        <span class="card-date">${highlightedDate}</span>
                    </div>
                    <div class="card-selectors">
                        <div class="card-checkbox" role="checkbox" aria-checked="${selectedNotes.has(note.id)}" tabindex="0">
                            <svg class="checkbox-tick" viewBox="0 0 24 24" width="12" height="12" stroke="currentColor" stroke-width="3" fill="none">
                                <polyline points="20 6 9 17 4 12"/>
                            </svg>
                        </div>
                    </div>
                </div>
                <div class="card-body">
                    ${highlightedHtml}
                </div>
                <div class="card-actions">
                    <a href="${note.link}" class="btn-card-link" target="_blank" rel="noopener noreferrer">
                        <span>Google Docs</span>
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
                    </a>
                    <button class="btn-card-tweet" aria-label="Compose tweet for this update">
                        <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                        <span>Tweet</span>
                    </button>
                </div>
            `;
            
            // Attach toggle selection click
            card.addEventListener('click', (e) => {
                // Ignore clicks on anchor links, tweet buttons, or inside elements that shouldn't toggle card selection
                if (e.target.closest('a') || e.target.closest('.btn-card-tweet')) {
                    return;
                }
                toggleNoteSelection(note.id);
            });
            
            // Tweet button click handler
            const cardTweetBtn = card.querySelector('.btn-card-tweet');
            cardTweetBtn.addEventListener('click', (e) => {
                e.stopPropagation(); // Avoid triggering selection
                openTweetComposer(generateTweetText(note));
            });
            
            notesGrid.appendChild(card);
        });
    }
    
    // Toggle card selection state
    function toggleNoteSelection(noteId) {
        if (selectedNotes.has(noteId)) {
            selectedNotes.delete(noteId);
        } else {
            selectedNotes.add(noteId);
        }
        updateSelectionUI();
    }
    
    // Update selections in UI elements (cards, checkbox states, floating selection bar)
    function updateSelectionUI() {
        // Update cards class in DOM
        document.querySelectorAll('.note-card').forEach(card => {
            const cardId = card.dataset.id;
            const checkbox = card.querySelector('.card-checkbox');
            
            if (selectedNotes.has(cardId)) {
                card.classList.add('selected');
                checkbox.setAttribute('aria-checked', 'true');
            } else {
                card.classList.remove('selected');
                checkbox.setAttribute('aria-checked', 'false');
            }
        });
        
        // Show/hide floating panel
        const selectedCount = selectedNotes.size;
        selectionCount.textContent = `${selectedCount} item${selectedCount === 1 ? '' : 's'} selected`;
        
        if (selectedCount > 0) {
            floatingBar.classList.add('active');
        } else {
            floatingBar.classList.remove('active');
        }
    }
    
    // Generate draft tweet for a single release note card
    function generateTweetText(note) {
        let emoji = '📢';
        const type = note.type.toLowerCase();
        if (type.includes('feature')) emoji = '🚀';
        else if (type.includes('issue')) emoji = '⚠️';
        else if (type.includes('breaking')) emoji = '💥';
        else if (type.includes('change')) emoji = '🔄';
        else if (type.includes('announcement')) emoji = '💡';
        
        let header = `${emoji} BigQuery ${note.type} (${note.date}):\n\n`;
        let footer = `\n\nDetails: ${note.link}\n#BigQuery #GoogleCloud`;
        
        // Standard tweet limit is 280 characters. We calculate remaining length for description
        const currentMetadataLength = header.length + footer.length;
        const availableDescLength = 280 - currentMetadataLength;
        
        let desc = note.text;
        if (desc.length > availableDescLength) {
            // Truncate nicely to fit standard limit
            desc = desc.substring(0, availableDescLength - 3) + '...';
        }
        
        return `${header}${desc}${footer}`;
    }
    
    // Compile a thread-style or summary tweet for multiple selections
    function generateBulkTweetText(notes) {
        let header = `📢 BigQuery Updates Summary:\n\n`;
        let footer = `\nRead details:\nhttps://cloud.google.com/bigquery/docs/release-notes\n#BigQuery #GoogleCloud`;
        
        let listText = '';
        notes.forEach(note => {
            let emoji = '🔹';
            const type = note.type.toLowerCase();
            if (type.includes('feature')) emoji = '🚀';
            else if (type.includes('issue')) emoji = '⚠️';
            else if (type.includes('breaking')) emoji = '💥';
            
            // Strip the year for brevity
            const shortDate = note.date.split(',')[0]; 
            let desc = note.text;
            if (desc.length > 55) {
                desc = desc.substring(0, 52) + '...';
            }
            listText += `${emoji} [${note.type}] (${shortDate}): ${desc}\n`;
        });
        
        // Check if the bulk tweet is too long. If so, let's limit description lengths further or prompt editing
        return `${header}${listText}${footer}`;
    }
    
    // Open Tweet Composer modal
    function openTweetComposer(initialText) {
        tweetTextarea.value = initialText;
        updateTweetComposerStats(initialText);
        
        tweetModal.classList.add('active');
        tweetModal.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden'; // Disable background scrolling
        
        // Auto focus text area
        setTimeout(() => tweetTextarea.focus(), 100);
    }
    
    // Close Tweet Composer modal
    function closeTweetModal() {
        tweetModal.classList.remove('active');
        tweetModal.setAttribute('aria-hidden', 'true');
        document.body.style.overflow = ''; // Re-enable background scrolling
    }
    
    // Update character counters and Twitter preview
    function updateTweetComposerStats(text) {
        // Update character counts (X standard character limit is 280)
        const charLen = text.length;
        charCountText.textContent = `${charLen} / 280`;
        
        // Update progress ring
        const maxLimit = 280;
        const progressPercentage = Math.min((charLen / maxLimit) * 100, 100);
        const ringCircumference = 62.83; // 2 * pi * r (r=10)
        const offset = ringCircumference - (progressPercentage / 100) * ringCircumference;
        charProgressRing.style.strokeDashoffset = offset;
        
        // Set warning states on progress ring and warning messages
        if (charLen > maxLimit) {
            charCountText.className = 'char-count danger';
            charProgressRing.style.stroke = 'hsl(0, 84%, 60%)'; // Crimson Red
            charWarning.style.display = 'block';
        } else if (charLen > 250) {
            charCountText.className = 'char-count warning';
            charProgressRing.style.stroke = 'hsl(35, 92%, 55%)'; // Amber Warning
            charWarning.style.display = 'none';
        } else {
            charCountText.className = 'char-count';
            charProgressRing.style.stroke = 'hsl(258, 90%, 66%)'; // Violet accent
            charWarning.style.display = 'none';
        }
        
        // Update visual tweet preview card
        tweetPreviewText.textContent = text || 'Write something to preview...';
    }
    
    // Toast notifications utility
    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.style.background = isError ? 'rgba(239, 68, 68, 0.95)' : 'rgba(16, 185, 129, 0.95)';
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
});
