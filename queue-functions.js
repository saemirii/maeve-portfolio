// Global admin state
let isAdminMode = false;

// Initialize queue on page load
document.addEventListener('DOMContentLoaded', async function() {
    try {
        await window.supabaseReady;
    } catch (err) {
        console.error('Supabase initialization failed; queue data will not load.', err);
        return;
    }

    await loadQueueData();

    // Set up real-time subscription if supported
    if (typeof supabase.channel === 'function') {
        try {
            supabase
                .channel('commissions_changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'commissions' }, () => {
                    loadQueueData();
                })
                .on('postgres_changes', { event: '*', schema: 'public', table: 'queue_settings' }, () => {
                    loadQueueSettings();
                })
                .subscribe();
        } catch (err) {
            console.warn('Realtime subscription failed to initialize:', err);
        }
    } else {
        console.warn('Realtime `channel` is not available on the Supabase client in this environment.');
    }

    // Refresh data every 30 seconds
    setInterval(loadQueueData, 30000);
});

// Load all queue data
async function loadQueueData() {
    await Promise.all([
        loadCommissions(),
        loadQueueSettings(),
        updateStats()
    ]);
}

// Load commissions from database
async function loadCommissions() {
    try {
        const { data: commissions, error } = await supabase
            .from('commissions')
            .select('*')
            .in('status', ['waiting', 'in_progress'])
            .order('position', { ascending: true })
            .order('created_at', { ascending: true });

        if (error) throw error;

        displayCommissions(commissions || []);
    } catch (error) {
        console.error('Error loading commissions:', error);
    }
}

// Display commissions in the queue
function displayCommissions(commissions) {
    const queueList = document.getElementById('queue-list');
    
    if (commissions.length === 0) {
        queueList.innerHTML = `
            <div class="empty-queue">
                <div class="empty-icon">🎨</div>
                <p>No active commissions at the moment</p>
                <p class="empty-subtext">Check back soon or request a commission!</p>
            </div>
        `;
        return;
    }

    queueList.innerHTML = commissions.map((comm, index) => `
        <div class="commission-item" data-id="${comm.id}">
            <div class="commission-header">
                <h3>#${index + 1} in Queue</h3>
                <span class="status-badge status-${comm.status}">${formatStatus(comm.status)}</span>
            </div>
            <div class="commission-details">
                <div class="detail-row">
                    <span class="detail-label">Client:</span>
                    <span class="detail-value">
                        ${comm.show_client_name ? comm.client_name : '🔒 [Incognito]'}
                    </span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Type:</span>
                    <span class="detail-value">${formatCommissionType(comm.commission_type)}</span>
                </div>
                <div class="detail-row">
                    <span class="detail-label">Price:</span>
                    <span class="detail-value">
                        ${comm.show_client_name ? '$' + comm.price : '🔒 [Hidden]'}
                    </span>
                </div>
                ${comm.notes ? `
                <div class="detail-row">
                    <span class="detail-label">Notes:</span>
                    <span class="detail-value">${comm.notes}</span>
                </div>
                ` : ''}
            </div>
            ${isAdminMode ? `
            <div class="commission-actions">
                <button class="action-btn complete-btn" onclick="updateCommissionStatus('${comm.id}', 'completed')">
                    ✓ Complete
                </button>
                <button class="action-btn edit-btn" onclick="editCommission('${comm.id}')">
                    ✏️ Edit
                </button>
                <button class="action-btn remove-btn" onclick="removeCommission('${comm.id}')">
                    ✕ Remove
                </button>
            </div>
            ` : ''}
        </div>
    `).join('');
}

// Load queue settings
async function loadQueueSettings() {
    try {
        const { data, error } = await supabase
            .from('queue_settings')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) throw error;

        const settings = data || {};
        updateQueueStatusDisplay(settings);
    } catch (error) {
        console.error('Error loading queue settings:', error);
    }
}

// Update queue status display
function updateQueueStatusDisplay(settings) {
    const statusBanner = document.getElementById('status-banner');
    const statusBadge = statusBanner.querySelector('.status-badge');
    const statusWarning = document.getElementById('status-warning');
    const statusMessage = document.getElementById('status-message');

    if (settings.is_open) {
        statusBanner.className = 'status-banner status-open';
        statusBadge.textContent = 'COMMISSIONS OPEN!';
        statusBadge.style.color = '#4a9f7a';
    } else {
        statusBanner.className = 'status-banner status-closed';
        statusBadge.textContent = 'COMMISSIONS CLOSED';
        statusBadge.style.color = '#d56b6b';
    }

    if (settings.show_status_message && settings.status_message) {
        statusWarning.style.display = 'flex';
        statusMessage.textContent = 'Status: ' + settings.status_message;
    } else {
        statusWarning.style.display = 'none';
    }
}

// Update statistics
async function updateStats() {
    try {
        // Get commission count
        const { count: totalCommissions, error: countError } = await supabase
            .from('commissions')
            .select('*', { count: 'exact', head: true })
            .in('status', ['waiting', 'in_progress']);

        if (countError) throw countError;

        // Get settings
        const { data: settings, error: settingsError } = await supabase
            .from('queue_settings')
            .select('total_slots')
            .eq('id', 1)
            .single();

        if (settingsError) throw settingsError;

        const totalSlots = settings?.total_slots || 5;
        const openSlots = Math.max(0, totalSlots - (totalCommissions || 0));

        // Update Open Slots
        document.getElementById('open-slots').textContent = `${openSlots}/${totalSlots}`;
        
        // Update stat card color based on availability
        const statCard = document.querySelector('.stat-dark');
        if (openSlots === 0) {
            statCard.style.background = 'rgba(213, 107, 107, 0.6)'; // Red
        } else if (openSlots <= 2) {
            statCard.style.background = 'rgba(212, 163, 84, 0.6)'; // Yellow
        } else {
            statCard.style.background = 'rgba(93, 186, 138, 0.6)'; // Green
        }

        // Update Current Queue
        document.getElementById('current-queue').textContent = totalCommissions || 0;

        // Update Estimated Wait
        const { data: waitTime, error: waitError } = await supabase
            .rpc('calculate_estimated_wait');

        if (!waitError && waitTime) {
            document.getElementById('estimated-wait').textContent = waitTime;
        }
    } catch (error) {
        console.error('Error updating stats:', error);
    }
}

// Admin Mode Toggle
document.getElementById('admin-toggle').addEventListener('click', function() {
    if (isAdminMode) {
        // Logout
        isAdminMode = false;
        this.textContent = 'Admin Mode';
        this.classList.remove('admin-active');
        document.getElementById('add-commission-btn').style.display = 'none';
        loadCommissions(); // Reload to hide admin buttons
    } else {
        // Show login modal
        document.getElementById('admin-login-modal').classList.add('active');
    }
});

// Admin Login
function closeAdminLogin() {
    document.getElementById('admin-login-modal').classList.remove('active');
    document.getElementById('admin-password').value = '';
}

function loginAdmin() {
    const password = document.getElementById('admin-password').value;
    
    if (password === ADMIN_PASSWORD) {
        isAdminMode = true;
        document.getElementById('admin-toggle').textContent = 'Admin Settings';
        document.getElementById('admin-toggle').classList.add('admin-active');
        document.getElementById('add-commission-btn').style.display = 'inline-block';
        document.getElementById('manage-requests-link').style.display = 'inline-block';
        closeAdminLogin();
        loadCommissions(); // Reload to show admin buttons
        
        // Update admin toggle to open settings
        document.getElementById('admin-toggle').onclick = function() {
            openAdminSettings();
        };
    } else {
        alert('Incorrect password!');
    }
}

// Add Commission Modal
document.getElementById('add-commission-btn').addEventListener('click', function() {
    document.getElementById('add-commission-modal').classList.add('active');
});

function closeAddCommission() {
    const modal = document.getElementById('add-commission-modal');
    modal.classList.remove('active');
    
    // Reset form
    document.getElementById('comm-client-name').value = '';
    document.getElementById('comm-type').value = '';
    document.getElementById('comm-status').value = 'waiting';
    document.getElementById('comm-price').value = '';
    document.getElementById('comm-notes').value = '';
    document.getElementById('comm-show-name').checked = false;
    
    // Reset modal to "Add" mode
    delete modal.dataset.editId;
    document.querySelector('#add-commission-modal h2').textContent = 'Add New Commission';
    document.querySelector('#add-commission-modal .btn-primary').textContent = 'Add Commission';
}

async function addCommission() {
    const clientName = document.getElementById('comm-client-name').value.trim();
    const type = document.getElementById('comm-type').value;
    const status = document.getElementById('comm-status').value;
    const price = document.getElementById('comm-price').value;
    const notes = document.getElementById('comm-notes').value.trim();
    const showName = document.getElementById('comm-show-name').checked;
    const modal = document.getElementById('add-commission-modal');
    const editId = modal.dataset.editId;

    if (!clientName || !type) {
        alert('Please fill in client name and commission type!');
        return;
    }

    try {
        if (editId) {
            // Update existing commission
            const { error } = await supabase
                .from('commissions')
                .update({
                    client_name: clientName,
                    commission_type: type,
                    status: status,
                    price: price || null,
                    notes: notes || null,
                    show_client_name: showName
                })
                .eq('id', editId);

            if (error) throw error;
            alert('Commission updated successfully!');
        } else {
            // Insert new commission
            const { error } = await supabase
                .from('commissions')
                .insert({
                    client_name: clientName,
                    commission_type: type,
                    status: status,
                    price: price || null,
                    notes: notes || null,
                    show_client_name: showName
                });

            if (error) throw error;
            alert('Commission added successfully!');
        }

        closeAddCommission();
        await loadQueueData();
    } catch (error) {
        console.error('Error saving commission:', error);
        alert('Error saving commission. Please try again.');
    }
}

// Update Commission Status
async function updateCommissionStatus(id, newStatus) {
    try {
        const { error } = await supabase
            .from('commissions')
            .update({ status: newStatus })
            .eq('id', id);

        if (error) throw error;

        await loadQueueData();
    } catch (error) {
        console.error('Error updating commission:', error);
        alert('Error updating commission status.');
    }
}

// Remove Commission
async function removeCommission(id) {
    if (!confirm('Are you sure you want to remove this commission?')) return;

    try {
        const { error } = await supabase
            .from('commissions')
            .delete()
            .eq('id', id);

        if (error) throw error;

        await loadQueueData();
    } catch (error) {
        console.error('Error removing commission:', error);
        alert('Error removing commission.');
    }
}

// Edit Commission
async function editCommission(id) {
    try {
        // Fetch the commission data
        const { data, error } = await supabase
            .from('commissions')
            .select('*')
            .eq('id', id)
            .single();

        if (error) throw error;

        // Populate the form with existing data
        document.getElementById('comm-client-name').value = data.client_name;
        document.getElementById('comm-type').value = data.commission_type;
        document.getElementById('comm-status').value = data.status;
        document.getElementById('comm-price').value = data.price || '';
        document.getElementById('comm-notes').value = data.notes || '';
        document.getElementById('comm-show-name').checked = data.show_client_name;

        // Store the ID for updating
        document.getElementById('add-commission-modal').dataset.editId = id;

        // Change modal title and button text
        document.querySelector('#add-commission-modal h2').textContent = 'Edit Commission';
        document.querySelector('#add-commission-modal .btn-primary').textContent = 'Update Commission';

        // Open modal
        document.getElementById('add-commission-modal').classList.add('active');
    } catch (error) {
        console.error('Error loading commission for edit:', error);
        alert('Error loading commission data.');
    }
}

// Admin Settings
function openAdminSettings() {
    loadSettingsToModal();
    document.getElementById('admin-settings-modal').classList.add('active');
}

function closeAdminSettings() {
    document.getElementById('admin-settings-modal').classList.remove('active');
}

async function loadSettingsToModal() {
    try {
        const { data, error } = await supabase
            .from('queue_settings')
            .select('*')
            .eq('id', 1)
            .single();

        if (error) throw error;

        const settings = data || {};
        
        // Update toggle buttons
        document.getElementById('toggle-open').classList.toggle('active', settings.is_open);
        document.getElementById('toggle-closed').classList.toggle('active', !settings.is_open);
        
        document.getElementById('settings-total-slots').value = settings.total_slots || 5;
        document.getElementById('settings-status-msg').value = settings.status_message || '';
        document.getElementById('settings-show-status').checked = settings.show_status_message;
        
        // Load current waitlist count
        const { count, error: countError } = await supabase
            .from('commissions')
            .select('*', { count: 'exact', head: true })
            .in('status', ['waiting', 'in_progress']);
        
        document.getElementById('settings-waitlist-count').value = count || 0;
    } catch (error) {
        console.error('Error loading settings:', error);
    }
}

function editWaitlistCount() {
    const input = document.getElementById('settings-waitlist-count');
    const currentValue = parseInt(input.value);
    
    const newValue = prompt('Enter the new waitlist count:', currentValue);
    
    if (newValue !== null && !isNaN(newValue) && newValue >= 0) {
        input.value = parseInt(newValue);
        alert('Waitlist count updated! Click "Save Settings" to apply changes.\n\nNote: This is a manual override. The actual commission count in the database will not change.');
    }
}

function setQueueStatus(isOpen) {
    document.getElementById('toggle-open').classList.toggle('active', isOpen);
    document.getElementById('toggle-closed').classList.toggle('active', !isOpen);
}

async function saveQueueSettings() {
    const isOpen = document.getElementById('toggle-open').classList.contains('active');
    const totalSlots = parseInt(document.getElementById('settings-total-slots').value);
    const statusMsg = document.getElementById('settings-status-msg').value.trim();
    const showStatus = document.getElementById('settings-show-status').checked;

    try {
        const { error } = await supabase
            .from('queue_settings')
            .update({
                is_open: isOpen,
                total_slots: totalSlots,
                status_message: statusMsg,
                show_status_message: showStatus
            })
            .eq('id', 1);

        if (error) throw error;

        closeAdminSettings();
        await loadQueueData();
        alert('Settings saved successfully!');
    } catch (error) {
        console.error('Error saving settings:', error);
        alert('Error saving settings. Please try again.');
    }
}

// Helper Functions
function formatStatus(status) {
    const statusMap = {
        'waiting': 'Waiting',
        'in_progress': 'In Progress',
        'completed': 'Completed'
    };
    return statusMap[status] || status;
}

function formatCommissionType(type) {
    const typeMap = {
        'headshot': 'Headshot/Half Body',
        'fullbody': 'Full Body',
        'sketch': 'Sketch',
        'reference_sheet': 'Reference Sheet'
    };
    return typeMap[type] || type;
}