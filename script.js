// Active navigation highlighting
// Modal functions
function openModal(type) {
    const modal = document.getElementById(type + '-modal');
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(type) {
    const modal = document.getElementById(type + '-modal');
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = 'auto';
        
        // Reset checkboxes and total
        const checkboxes = modal.querySelectorAll('input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = false);
    updateModalTotal(type);
    }
}

function updateModalTotal(type) {
    const modal = document.getElementById(type + '-modal');
    if (!modal) return;
    const checkboxes = modal.querySelectorAll('input[type="checkbox"]:checked');
    const basePrice = type === 'headshot' ? 15 : 30;
    let total = basePrice;
    checkboxes.forEach(cb => {
        total += parseInt(cb.dataset.price);
    });
    const totalElement = document.getElementById(type + '-total');
    if (totalElement) {
        totalElement.textContent = `$${total}`;
    }
}

// Close modal when clicking outside
window.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal')) {
        const modalId = e.target.id.replace('-modal', '');
        closeModal(modalId);
    }
});

document.addEventListener('DOMContentLoaded', function() {
    // Get current page from URL
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    
    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
});

    // Browser navigation buttons
    const backBtn = document.querySelector('.nav-btn:nth-child(1)');
    const forwardBtn = document.querySelector('.nav-btn:nth-child(2)');
    const refreshBtn = document.querySelector('.nav-btn:nth-child(3)');

    if (backBtn) {
        backBtn.addEventListener('click', () => window.history.back());
    }
    if (forwardBtn) {
        forwardBtn.addEventListener('click', () => window.history.forward());
    }
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => window.location.reload());
    }

    // Reviews page functionality
    if (document.getElementById('unlock-btn')) {
        const unlockBtn = document.getElementById('unlock-btn');
        const reviewCodeInput = document.getElementById('review-code');
        const reviewFormContainer = document.getElementById('review-form-container');
        const unlockSection = document.querySelector('.review-unlock-section');

        unlockBtn.addEventListener('click', function() {
            const code = reviewCodeInput.value.trim();
            
            if (code.length > 0) {
                // Simple validation - any code unlocks it
                unlockSection.style.display = 'none';
                reviewFormContainer.classList.remove('hidden');
                reviewFormContainer.scrollIntoView({ behavior: 'smooth' });
            } else {
                alert('Please enter a review code!');
            }
        });

        // Star rating functionality
        const stars = document.querySelectorAll('.star');
        let selectedRating = 0;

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

        function updateStars(rating) {
            stars.forEach(star => {
                const starRating = parseInt(star.getAttribute('data-rating'));
                if (starRating <= rating) {
                    star.classList.add('active');
                } else {
                    star.classList.remove('active');
                }
            });
        }

    // Prices page - View Details buttons
    const detailButtons = document.querySelectorAll('.price-card .btn');
    detailButtons.forEach(btn => {
        btn.addEventListener('click', function() {
            const card = this.closest('.price-card');
            const title = card.querySelector('h2').textContent;
        });
    });

    // Home page - Gallery and Request Commission buttons
    const galleryBtn = document.querySelector('.btn-secondary');
    const commissionBtn = document.querySelector('.hero-buttons .btn-primary');

    if (galleryBtn) {
        galleryBtn.addEventListener('click', function() {
        });
    }

    if (commissionBtn) {
        commissionBtn.addEventListener('click', function() {
            window.location.href = 'queue.html';
        });
    }

    // TOS Page - Dropdown functionality
    document.querySelectorAll('.dropdown-header').forEach(header => {
        header.addEventListener('click', function() {
            const dropdown = this.closest('.tos-dropdown');
            dropdown.classList.toggle('collapsed');
        });
    });

        // NSFW Modal logic for TOS page
        const nsfwTrigger = document.getElementById('nsfw-trigger');
        const nsfwModal = document.getElementById('nsfw-modal');
        const nsfwClose = document.getElementById('nsfw-close');

        if (nsfwTrigger && nsfwModal && nsfwClose) {
            nsfwTrigger.addEventListener('click', function() {
                nsfwModal.style.display = 'flex';
                nsfwModal.focus();
            });
            nsfwTrigger.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    nsfwModal.style.display = 'flex';
                    nsfwModal.focus();
                }
            });
            nsfwClose.addEventListener('click', function() {
                nsfwModal.style.display = 'none';
            });
            nsfwClose.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    nsfwModal.style.display = 'none';
                }
            });
            nsfwModal.addEventListener('click', function(e) {
                if (e.target === nsfwModal) {
                    nsfwModal.style.display = 'none';
                }
            });
        }

    // Queue page - auto-update simulation
    if (document.querySelector('.queue-page')) {
        const autoUpdateBadge = document.querySelector('.auto-update');
        if (autoUpdateBadge) {
            setInterval(() => {
                autoUpdateBadge.style.opacity = '0.5';
                setTimeout(() => {
                    autoUpdateBadge.style.opacity = '1';
                }, 500);
            }, 5000);
        }
    }

    // Add hover effects to buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        btn.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
};

const trigger = document.getElementById("nsfw-trigger");
const modal = document.getElementById("nsfw-modal");
const closeBtn = document.querySelector(".close");

if (trigger && modal) {
    trigger.onclick = () => {
        modal.style.display = "block";
    };
}

if (closeBtn && modal) {
    closeBtn.onclick = () => {
        modal.style.display = "none";
    };
}

window.onclick = (e) => {
    if (modal && e.target === modal) {
        modal.style.display = "none";
    }
}

document.addEventListener("DOMContentLoaded", () => {

    const discordBtn = document.getElementById("discord-copy");
    if (discordBtn) {
        discordBtn.addEventListener("click", function (e) {
            e.preventDefault();
            navigator.clipboard.writeText("maeverinthena").then(() => {
                alert("Discord username copied: maeverinthena");
            });
        });
    }

});

// Secret key combo to toggle Admin Mode: Ctrl + $
document.addEventListener("keydown", function(e) {
    // Ctrl + $ (Shift + 4)
    if (e.ctrlKey && e.key === "4") {
        // List of all admin buttons on different pages
        const adminButtons = [
            document.getElementById("admin-toggle"),       // Queue page
            document.getElementById("reviews-admin-toggle"), // Reviews page
            document.getElementById("gallery-admin-toggle")  // Gallery page
        ];

        // Toggle visibility for each button if it exists
        adminButtons.forEach(btn => {
            if (!btn) return;

            if (btn.style.display === "inline-block") {
                btn.style.display = "none";
                document.body.classList.remove("admin-active");
            } else {
                btn.style.display = "inline-block";
                document.body.classList.add("admin-active");
                // Optional styling
                btn.style.background = "#0070ba";
                btn.style.color = "#fff";
            }
        });
    }
});

