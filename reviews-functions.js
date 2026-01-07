// Reviews admin state
let isReviewsAdmin = false;
let selectedRating = 0;
let currentReviewCode = '';

document.addEventListener('DOMContentLoaded', async function() {
    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; reviews will not load.', err);
        return;
    }

    loadReviews();
    setupStarRating();
    setupReviewUnlock();
});

// Admin Mode Toggle
document.getElementById('reviews-admin-toggle')?.addEventListener('click', function() {
    if (isReviewsAdmin) {
        // Logout
        isReviewsAdmin = false;
        this.textContent = 'Admin Mode';
        this.classList.remove('admin-active');
        document.getElementById('admin-code-section').style.display = 'none';
        loadReviews();
    } else {
        // Show login modal
        document.getElementById('reviews-admin-login-modal').classList.add('active');
    }
});

function closeReviewsAdminLogin() {
    document.getElementById('reviews-admin-login-modal').classList.remove('active');
}

function loginReviewsAdmin() {
    const password = document.getElementById('reviews-admin-password').value;
    
    if (password === ADMIN_PASSWORD) {
        isReviewsAdmin = true;
        document.getElementById('reviews-admin-toggle').textContent = '🔓 Admin Mode';
        document.getElementById('reviews-admin-toggle').classList.add('admin-active');
        document.getElementById('admin-code-section').style.display = 'block';
        closeReviewsAdminLogin();
        loadReviewCodes();
        loadReviews();
    } else {
        alert('Incorrect password!');
    }
}

// Load reviews
async function loadReviews() {
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot load reviews.');
        return;
    }

    try {
        let query = supabase.from('client_reviews').select('*');
        
        if (!isReviewsAdmin) {
            query = query.eq('is_approved', true);
        }
        
        const { data: reviews, error } = await query.order('created_at', { ascending: false });
        
        if (error) throw error;
        
        displayReviews(reviews || []);
    } catch (error) {
        console.error('Error loading reviews:', error);
    }
}

// Display reviews
function displayReviews(reviews) {
    const reviewsList = document.getElementById('reviews-list');
    const heading = reviewsList.querySelector('.section-heading');
    
    if (reviews.length === 0) {
        reviewsList.innerHTML = '<h2 class="section-heading">Client Reviews</h2><div class="no-reviews"><p>No reviews yet. Be the first to leave one!</p></div>';
        return;
    }
    
    reviewsList.innerHTML = '<h2 class="section-heading">Client Reviews</h2>' + reviews.map(review => `
        <div class="review-item ${!review.is_approved ? 'review-pending' : ''}">
            <div class="review-header">
                <strong>${review.client_name}</strong>
                <span class="review-stars">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span>
            </div>
            ${!review.is_approved && isReviewsAdmin ? '<span class="pending-badge">Pending Approval</span>' : ''}
            <p class="review-text">${review.review_text}</p>
            <p class="review-date">${formatDate(review.created_at)}</p>
            ${isReviewsAdmin ? `
                <div class="review-admin-actions">
                    ${!review.is_approved ? `
                        <button class="btn btn-sm btn-primary" onclick="approveReview('${review.id}')">✓ Approve</button>
                    ` : ''}
                    <button class="btn btn-sm btn-delete" onclick="deleteReview('${review.id}')">✕ Delete</button>
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Review unlock functionality
function setupReviewUnlock() {
    const unlockBtn = document.getElementById('unlock-btn');
    
    if (unlockBtn) {
        unlockBtn.addEventListener('click', async function() {
            const code = document.getElementById('review-code').value.trim();
            
            if (!code) {
                alert('Please enter a review code!');
                return;
            }
            
            try {
                // Check if code exists and is unused
                const { data, error } = await supabase
                    .from('review_codes')
                    .select('*')
                    .eq('code', code)
                    .eq('is_used', false)
                    .single();
                
                if (error || !data) {
                    alert('Invalid or already used review code!');
                    return;
                }
                
                // Unlock form
                currentReviewCode = code;
                document.querySelector('.review-unlock-section').style.display = 'none';
                document.getElementById('review-form-container').classList.remove('hidden');
                document.getElementById('reviewer-name').value = data.client_name;
                document.getElementById('review-form-container').scrollIntoView({ behavior: 'smooth' });
            } catch (error) {
                console.error('Error verifying code:', error);
                alert('Error verifying code. Please try again.');
            }
        });
    }
}

// Star rating functionality
function setupStarRating() {
    const stars = document.querySelectorAll('.star');
    
    stars.forEach(star => {
        star.addEventListener('click', function() {
            selectedRating = parseInt(this.getAttribute('data-rating'));
            updateStars(selectedRating);
        });
        
        star.addEventListener('mouseenter', function() {
            const rating = parseInt(this.getAttribute('data-rating'));
            updateStars(rating);
        });
    });
    
    const starRatingContainer = document.getElementById('star-rating');
    if (starRatingContainer) {
        starRatingContainer.addEventListener('mouseleave', function() {
            updateStars(selectedRating);
        });
    }
}

function updateStars(rating) {
    document.querySelectorAll('.star').forEach(star => {
        const starRating = parseInt(star.getAttribute('data-rating'));
        if (starRating <= rating) {
            star.classList.add('active');
        } else {
            star.classList.remove('active');
        }
    });
}

// Submit review
document.getElementById('review-form')?.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const name = document.getElementById('reviewer-name').value.trim();
    const reviewText = document.getElementById('review-text').value.trim();
    
    if (selectedRating === 0) {
        alert('Please select a star rating!');
        return;
    }
    
    if (!currentReviewCode) {
        alert('Invalid review code!');
        return;
    }
    
    try {
        // Insert review
        const { error: reviewError } = await supabase
            .from('client_reviews')
            .insert({
                review_code: currentReviewCode,
                client_name: name,
                rating: selectedRating,
                review_text: reviewText,
                is_approved: false
            });
        
        if (reviewError) throw reviewError;
        
        // Mark code as used
        const { error: codeError } = await supabase
            .from('review_codes')
            .update({ 
                is_used: true,
                used_at: new Date().toISOString()
            })
            .eq('code', currentReviewCode);
        
        if (codeError) throw codeError;
        
        alert('Thank you for your review! It will be visible once approved.');
        
        // Reset form
        this.reset();
        selectedRating = 0;
        updateStars(0);
        currentReviewCode = '';
        document.getElementById('review-form-container').classList.add('hidden');
        document.querySelector('.review-unlock-section').style.display = 'block';
        document.getElementById('review-code').value = '';
        
        loadReviews();
    } catch (error) {
        console.error('Error submitting review:', error);
        alert('Error submitting review. Please try again.');
    }
});

// Admin: Load review codes
async function loadReviewCodes() {
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot load review codes.');
        return;
    }

    try {
        const { data: codes, error } = await supabase
            .from('review_codes')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        displayReviewCodes(codes || []);
    } catch (error) {
        console.error('Error loading codes:', error);
    }
}

// Display review codes
function displayReviewCodes(codes) {
    const codesList = document.getElementById('codes-list');
    
    if (codes.length === 0) {
        codesList.innerHTML = '<p class="no-codes">No codes generated yet</p>';
        return;
    }
    
    codesList.innerHTML = codes.map(code => `
        <div class="code-item ${code.is_used ? 'code-used' : ''}">
            <div class="code-header">
                <strong>${code.client_name}</strong>
                <span class="code-status">${code.is_used ? '✓ Used' : 'Active'}</span>
            </div>
            <div class="code-display-box">
                <code>${code.code}</code>
                <button class="btn-copy" onclick="copyCode('${code.code}')">📋</button>
            </div>
            ${code.is_used ? `<p class="code-used-date">Used on ${formatDate(code.used_at)}</p>` : ''}
            <button class="btn-delete-small" onclick="deleteCode('${code.id}')">Delete</button>
        </div>
    `).join('');
}

// Generate code modal
function openGenerateCodeModal() {
    generateRandomCode();
    document.getElementById('generate-code-modal').classList.add('active');
}

function closeGenerateCodeModal() {
    document.getElementById('generate-code-modal').classList.remove('active');
    document.getElementById('code-client-name').value = '';
}

function generateRandomCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    document.getElementById('generated-code').value = code;
}

async function createReviewCode() {
    const clientName = document.getElementById('code-client-name').value.trim();
    const code = document.getElementById('generated-code').value.trim();
    
    if (!clientName) {
        alert('Please enter a client name!');
        return;
    }

    // Wait for Supabase client to be ready
    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; cannot create review code.', err);
        alert('Unable to create review code right now. Please try again later.');
        return;
    }
    
    try {
        const { error } = await supabase
            .from('review_codes')
            .insert({
                code: code,
                client_name: clientName
            });
        
        if (error) throw error;
        
        alert(`Review code created successfully!\n\nCode: ${code}\nClient: ${clientName}\n\nShare this code with ${clientName} to leave a review.`);
        closeGenerateCodeModal();
        loadReviewCodes();
    } catch (error) {
        console.error('Error creating code:', error);
        if (error.code === '23505') {
            alert('This code already exists. Please generate a new one.');
        } else {
            alert('Error creating code. Please try again.');
        }
    }
}

function copyCode(code) {
    navigator.clipboard.writeText(code).then(() => {
        alert('Code copied to clipboard!');
    });
}

async function deleteCode(id) {
    if (!confirm('Are you sure you want to delete this code?')) return;

    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; cannot delete review code.', err);
        alert('Unable to delete review code right now. Please try again later.');
        return;
    }

    try {
        const { error } = await supabase
            .from('review_codes')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        loadReviewCodes();
    } catch (error) {
        console.error('Error deleting code:', error);
        alert('Error deleting code.');
    }
}

async function approveReview(id) {
    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; cannot approve review.', err);
        alert('Unable to approve review right now. Please try again later.');
        return;
    }

    try {
        const { error } = await supabase
            .from('client_reviews')
            .update({ is_approved: true })
            .eq('id', id);
        
        if (error) throw error;
        
        loadReviews();
    } catch (error) {
        console.error('Error approving review:', error);
        alert('Error approving review.');
    }
}

async function deleteReview(id) {
    if (!confirm('Are you sure you want to delete this review?')) return;

    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; cannot delete review.', err);
        alert('Unable to delete review right now. Please try again later.');
        return;
    }

    try {
        const { error } = await supabase
            .from('client_reviews')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        loadReviews();
    } catch (error) {
        console.error('Error deleting review:', error);
        alert('Error deleting review.');
    }
}

function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}