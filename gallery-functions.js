// Gallery Admin State
let isGalleryAdminMode = false;
let currentUploadMethod = 'file';
let uploadedImageData = null;

// Initialize gallery on page load
document.addEventListener('DOMContentLoaded', async function() {
    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; gallery will not load.', err);
        return;
    }

    await loadGallery();

    // Set up real-time subscription if supported
    if (typeof supabase.channel === 'function') {
        try {
            supabase
                .channel('gallery_changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'gallery' }, () => {
                    loadGallery();
                })
                .subscribe();
        } catch (err) {
            console.warn('Gallery realtime subscription failed:', err);
        }
    }

    // Set up file upload handlers
    setupFileUpload();
    setupUrlPreview();
});

// Load gallery items
async function loadGallery() {
    try {
        const { data: artworks, error } = await supabase
            .from('gallery')
            .select('*')
            .eq('is_visible', true)
            .order('created_at', { ascending: false });

        if (error) throw error;

        displayGallery(artworks || []);
    } catch (error) {
        console.error('Error loading gallery:', error);
    }
}

// Display gallery items
function displayGallery(artworks) {
    const galleryGrid = document.getElementById('gallery-grid');
    
    if (artworks.length === 0) {
        galleryGrid.innerHTML = `
            <div class="empty-gallery">
                <div class="empty-icon">🎨</div>
                <p>No artworks in the gallery yet</p>
                <p class="empty-subtext">Check back soon to see my latest work!</p>
            </div>
        `;
        return;
    }

    galleryGrid.innerHTML = artworks.map(art => `
        <div class="gallery-item" data-id="${art.id}">
            <div class="gallery-image-container" onclick="openImageViewer('${art.id}', '${art.image_url}', '${art.finished_date || ''}', '${art.client_name || ''}')">
                <img src="${art.image_url}" alt="Artwork" class="gallery-image" loading="lazy">
                <div class="gallery-overlay">
                    <span class="zoom-icon">🔍</span>
                </div>
            </div>
            <div class="gallery-info">
                <p class="gallery-date">
                    <span class="date-icon">📅</span>
                    ${formatDate(art.finished_date)}
                </p>
                ${isGalleryAdminMode ? `
                    <p class="gallery-client-admin">
                        <span class="client-icon">👤</span>
                        ${art.client_name || 'No client name'}
                    </p>
                ` : ''}
            </div>
            ${isGalleryAdminMode ? `
                <div class="gallery-admin-actions">
                    <button class="gallery-action-btn edit-btn" onclick="editArtwork('${art.id}')">✏️</button>
                    <button class="gallery-action-btn delete-btn" onclick="deleteArtwork('${art.id}')">🗑️</button>
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Format date for display
function formatDate(dateString) {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

// Admin Mode Toggle
document.getElementById('gallery-admin-toggle')?.addEventListener('click', function() {
    if (isGalleryAdminMode) {
        // Logout
        isGalleryAdminMode = false;
        this.textContent = 'Admin Mode';
        this.classList.remove('admin-active');
        document.getElementById('add-artwork-btn').style.display = 'none';
        loadGallery();
    } else {
        // Show login modal
        document.getElementById('gallery-admin-login-modal').classList.add('active');
    }
});

// Admin Login
function closeGalleryAdminLogin() {
    document.getElementById('gallery-admin-login-modal').classList.remove('active');
    document.getElementById('gallery-admin-password').value = '';
}

function loginGalleryAdmin() {
    const password = document.getElementById('gallery-admin-password').value;
    
    if (password === ADMIN_PASSWORD) {
        isGalleryAdminMode = true;
        document.getElementById('gallery-admin-toggle').textContent = '🔓 Admin Mode';
        document.getElementById('gallery-admin-toggle').classList.add('admin-active');
        document.getElementById('add-artwork-btn').style.display = 'inline-block';
        closeGalleryAdminLogin();
        loadGallery();
    } else {
        alert('Incorrect password!');
    }
}

// Add Artwork Modal
document.getElementById('add-artwork-btn')?.addEventListener('click', function() {
    document.getElementById('add-artwork-modal').classList.add('active');
    // Set default date to today
    document.getElementById('artwork-finished-date').valueAsDate = new Date();
});

function closeAddArtwork() {
    document.getElementById('add-artwork-modal').classList.remove('active');
    resetArtworkForm();
}

function resetArtworkForm() {
    document.getElementById('artwork-file').value = '';
    document.getElementById('artwork-url').value = '';
    document.getElementById('artwork-client-name').value = '';
    document.getElementById('artwork-finished-date').value = '';
    document.getElementById('preview-container').style.display = 'none';
    document.getElementById('url-preview-container').style.display = 'none';
    uploadedImageData = null;
    delete document.getElementById('add-artwork-modal').dataset.editId;
    document.querySelector('#add-artwork-modal h2').textContent = 'Add New Artwork';
    document.getElementById('save-artwork-btn').textContent = 'Add Artwork';
}

// Upload Method Toggle
function setUploadMethod(method, event) {
    currentUploadMethod = method;
    const buttons = document.querySelectorAll('.method-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    if (event && event.target) {
        event.target.classList.add('active');
    } else {
        // fallback: activate correct button by method
        buttons.forEach(btn => {
            if ((method === 'file' && btn.textContent.includes('Upload File')) ||
                (method === 'url' && btn.textContent.includes('Image URL'))) {
                btn.classList.add('active');
            }
        });
    }
    if (method === 'file') {
        document.getElementById('file-upload-section').style.display = 'block';
        document.getElementById('url-upload-section').style.display = 'none';
    } else {
        document.getElementById('file-upload-section').style.display = 'none';
        document.getElementById('url-upload-section').style.display = 'block';
    }
}

// File Upload Handling
function setupFileUpload() {
    const fileInput = document.getElementById('artwork-file');
    const uploadArea = document.getElementById('file-upload-area');
    
    if (!fileInput || !uploadArea) return;

    fileInput.addEventListener('change', handleFileSelect);
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragover');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragover');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            fileInput.files = files;
            handleFileSelect({ target: fileInput });
        }
    });
}

function handleFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        alert('Please select an image file!');
        return;
    }
    
    if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB!');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = (e) => {
        uploadedImageData = e.target.result;
        document.getElementById('image-preview').src = e.target.result;
        document.getElementById('preview-container').style.display = 'block';
        document.querySelector('.upload-placeholder').style.display = 'none';
    };
    reader.readAsDataURL(file);
}

function removePreview() {
    document.getElementById('artwork-file').value = '';
    document.getElementById('preview-container').style.display = 'none';
    document.querySelector('.upload-placeholder').style.display = 'block';
    uploadedImageData = null;
}

// URL Preview
function setupUrlPreview() {
    const urlInput = document.getElementById('artwork-url');
    if (!urlInput) return;
    
    urlInput.addEventListener('input', debounce(function() {
        const url = this.value.trim();
        if (url && isValidUrl(url)) {
            document.getElementById('url-image-preview').src = url;
            document.getElementById('url-preview-container').style.display = 'block';
        } else {
            document.getElementById('url-preview-container').style.display = 'none';
        }
    }, 500));
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Save Artwork
async function saveArtwork() {
    const clientName = document.getElementById('artwork-client-name').value.trim();
    const finishedDate = document.getElementById('artwork-finished-date').value;
    const modal = document.getElementById('add-artwork-modal');
    const editId = modal.dataset.editId;
    
    let imageUrl;
    
    if (currentUploadMethod === 'file') {
        if (!uploadedImageData && !editId) {
            alert('Please select an image!');
            return;
        }
        imageUrl = uploadedImageData;
    } else {
        imageUrl = document.getElementById('artwork-url').value.trim();
        if (!imageUrl && !editId) {
            alert('Please enter an image URL!');
            return;
        }
        if (imageUrl && !isValidUrl(imageUrl)) {
            alert('Please enter a valid URL!');
            return;
        }
    }
    
    if (!finishedDate) {
        alert('Please select a finished date!');
        return;
    }
    
    try {
        const artworkData = {
            client_name: clientName || null,
            finished_date: finishedDate,
        };
        
        if (imageUrl) {
            artworkData.image_url = imageUrl;
        }
        
        if (editId) {
            // Update existing artwork
            const { error } = await supabase
                .from('gallery')
                .update(artworkData)
                .eq('id', editId);
            
            if (error) throw error;
            alert('Artwork updated successfully!');
        } else {
            // Insert new artwork
            artworkData.image_url = imageUrl;
            const { error } = await supabase
                .from('gallery')
                .insert(artworkData);
            
            if (error) throw error;
            alert('Artwork added successfully!');
        }
        
        closeAddArtwork();
        await loadGallery();
    } catch (error) {
        console.error('Error saving artwork:', error);
        alert('Error saving artwork. Please try again.');
    }
}

// Edit Artwork
async function editArtwork(id) {
    try {
        const { data, error } = await supabase
            .from('gallery')
            .select('*')
            .eq('id', id)
            .single();
        
        if (error) throw error;
        
        // Populate form
        document.getElementById('artwork-url').value = data.image_url;
        document.getElementById('artwork-client-name').value = data.client_name || '';
        document.getElementById('artwork-finished-date').value = data.finished_date || '';
        
        // Set to URL mode and show preview
    setUploadMethod('url', null);
        document.querySelector('.method-btn:nth-child(2)').click();
        document.getElementById('url-image-preview').src = data.image_url;
        document.getElementById('url-preview-container').style.display = 'block';
        
        // Store edit ID
        document.getElementById('add-artwork-modal').dataset.editId = id;
        document.querySelector('#add-artwork-modal h2').textContent = 'Edit Artwork';
        document.getElementById('save-artwork-btn').textContent = 'Update Artwork';
        
        document.getElementById('add-artwork-modal').classList.add('active');
    } catch (error) {
        console.error('Error loading artwork:', error);
        alert('Error loading artwork data.');
    }
}

// Delete Artwork
async function deleteArtwork(id) {
    if (!confirm('Are you sure you want to delete this artwork?')) return;
    
    try {
        const { error } = await supabase
            .from('gallery')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        await loadGallery();
        alert('Artwork deleted successfully!');
    } catch (error) {
        console.error('Error deleting artwork:', error);
        alert('Error deleting artwork.');
    }
}

// Image Viewer
function openImageViewer(id, imageUrl, finishedDate, clientName) {
    document.getElementById('viewer-image').src = imageUrl;
    document.getElementById('viewer-date').textContent = formatDate(finishedDate);
    
    if (isGalleryAdminMode && clientName) {
        document.getElementById('viewer-client').textContent = `Client: ${clientName}`;
        document.getElementById('viewer-client').style.display = 'block';
    } else {
        document.getElementById('viewer-client').style.display = 'none';
    }
    
    document.getElementById('image-viewer-modal').classList.add('active');
}

function closeImageViewer() {
    document.getElementById('image-viewer-modal').classList.remove('active');
}