// Admin authentication for manage requests
let isManageAdmin = false;

function loginManageAdmin() {
    const password = document.getElementById('manage-admin-password').value;
    
    if (password === ADMIN_PASSWORD) {
        isManageAdmin = true;
        document.getElementById('manage-admin-login-modal').classList.remove('active');
        loadRequests();
    } else {
        alert('Incorrect password!');
    }
}

// Load all commission requests
async function loadRequests() {
    if (!isManageAdmin) return;
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot load requests.');
        return;
    }

    try {
        const { data: requests, error } = await supabase
            .from('commission_requests')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        displayRequests(requests || []);
    } catch (error) {
        console.error('Error loading requests:', error);
    }
}

// Display requests
function displayRequests(requests) {
    const requestsList = document.getElementById('requests-list');
    
    if (requests.length === 0) {
        requestsList.innerHTML = `
            <div class="empty-requests">
                <p>No commission requests yet</p>
            </div>
        `;
        return;
    }
    
    requestsList.innerHTML = requests.map(req => {
        const addons = Array.isArray(req.addons) ? req.addons : [];
        const statusClass = req.status === 'approved' ? 'approved' : req.status === 'in_progress' ? 'in-progress' : 'pending';
        
        return `
            <div class="request-card">
                <div class="request-header">
                    <h3>${req.client_name}</h3>
                    <span class="request-status ${statusClass}">${formatStatus(req.status)}</span>
                </div>
                <p class="request-date">${formatDateTime(req.created_at)}</p>
                
                <div class="request-details-grid">
                    <div class="request-detail">
                        <strong>Commission Type</strong>
                        <p>${formatCommissionType(req.commission_type)}</p>
                    </div>
                    <div class="request-detail">
                        <strong>Priority</strong>
                        <p>${formatPriority(req.priority)}</p>
                    </div>
                </div>
                
                <div class="request-detail">
                    <strong>Character Description</strong>
                    <p class="request-description">${req.character_description}</p>
                </div>
                
                ${addons.length > 0 ? `
                    <div class="request-detail">
                        <strong>Add-ons</strong>
                        <p>${addons.map(a => a.name).join(', ')}</p>
                    </div>
                ` : ''}
                
                <div class="request-details-grid">
                    <div class="request-detail">
                        <strong>Payment Method</strong>
                        <p>${formatPaymentMethod(req.payment_method)}</p>
                    </div>
                    <div class="request-detail">
                        <strong>Estimated Total</strong>
                        <p class="request-total">$${req.estimated_total}</p>
                    </div>
                </div>
                
                ${req.additional_notes ? `
                    <div class="request-detail">
                        <strong>Additional Notes</strong>
                        <p>${req.additional_notes}</p>
                    </div>
                ` : ''}
                
                <div class="request-actions">
                    <select class="status-dropdown" onchange="updateRequestStatus('${req.id}', this.value)">
                        <option value="pending" ${req.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="approved" ${req.status === 'approved' ? 'selected' : ''}>Approved</option>
                        <option value="in_progress" ${req.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                        <option value="completed" ${req.status === 'completed' ? 'selected' : ''}>Completed</option>
                    </select>
                    <button class="btn-delete" onclick="deleteRequest('${req.id}')">✕ Delete Request</button>
                </div>
            </div>
        `;
    }).join('');
}

// Update request status
async function updateRequestStatus(id, newStatus) {
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot update request status.');
        return;
    }

    try {
        const { error } = await supabase
            .from('commission_requests')
            .update({ status: newStatus })
            .eq('id', id);
        
        if (error) throw error;
        
        await loadRequests();
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Error updating request status.');
    }
}

// Delete request
async function deleteRequest(id) {
    if (!confirm('Are you sure you want to delete this request?')) return;
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot delete request.');
        return;
    }

    try {
        const { error } = await supabase
            .from('commission_requests')
            .delete()
            .eq('id', id);
        
        if (error) throw error;
        
        await loadRequests();
    } catch (error) {
        console.error('Error deleting request:', error);
        alert('Error deleting request.');
    }
}

// Format functions
function formatStatus(status) {
    const statusMap = {
        pending: 'Pending',
        approved: 'Approved',
        in_progress: 'In Progress',
        completed: 'Completed'
    };
    return statusMap[status] || status;
}

function formatCommissionType(type) {
    const typeMap = {
        headshot: 'Headshot/Half Body',
        fullbody: 'Full Body',
        sketch: 'Sketch',
        reference_sheet: 'Reference Sheet'
    };
    return typeMap[type] || type;
}

function formatPriority(priority) {
    const priorityMap = {
        normal: 'Normal Priority (1-5 weeks)',
        high: 'High Priority (1-2 weeks)',
        urgent: 'Urgent (Within 1 week)'
    };
    return priorityMap[priority] || priority;
}

function formatPaymentMethod(method) {
    const methodMap = {
        paypal: 'PayPal',
        cashapp: 'CashApp',
        kofi: 'Ko-fi',
        giftcard: 'Gift Card'
    };
    return methodMap[method] || method;
}

function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}