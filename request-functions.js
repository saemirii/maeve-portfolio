// Commission request state
let currentRequestData = {};

// Add-ons by commission type
const addonsByType = {
    headshot: [
        { name: 'Detailed Background', price: 5 },
        { name: 'Realistic Details (May change)', price: 30 },
        { name: 'Extra Character', price: 10 },
        { name: 'Complex Mutations/Skin', price: 5 }
    ],
    fullbody: [
        { name: 'Detailed Background', price: 20 },
        { name: 'Extra Character', price: 10 },
        { name: 'Realistic Details (May change)', price: 30 },
        { name: 'Complex Mutations/Skins', price: 5 }
    ],
    sketch: [
        { name: 'Extra Character', price: 5 },
        { name: 'Simple Background', price: 3 }
    ],
    reference_sheet: [
        { name: 'Extra Pose', price: 15 },
        { name: 'Color Palette', price: 5 },
        { name: 'Extra Details Sheet', price: 20 }
    ]
};

// Base prices
const basePrices = {
    headshot: 15,
    fullbody: 30,
    sketch: 10,
    reference_sheet: 50
};

// Update add-ons based on selected commission type
function updateAddonsAndTotal() {
    updateAddons();
    updateTotal();
}

function updateAddons() {
    const typeSelect = document.getElementById('req-comm-type');
    const type = typeSelect.value;
    const addonsSection = document.getElementById('addons-section');
    const addonsList = document.getElementById('addons-list');
    
    if (!type) {
        addonsSection.style.display = 'none';
        updateTotal();
        return;
    }
    
    addonsSection.style.display = 'block';
    const addons = addonsByType[type] || [];
    
    addonsList.innerHTML = addons.map((addon, index) => `
        <label class="checkbox-option">
            <input type="checkbox" data-price="${addon.price}" data-name="${addon.name}" onchange="updateTotal()">
            <div class="checkbox-content">
                <span class="checkbox-label">${addon.name}</span>
                <span class="checkbox-price">+ ${addon.price}</span>
            </div>
        </label>
    `).join('');
    
    updateTotal();
}

// Update total price
function updateTotal() {
    const typeSelect = document.getElementById('req-comm-type');
    const type = typeSelect.value;
    
    if (!type) {
        document.getElementById('total-amount').textContent = '$0';
        return;
    }
    
    let total = basePrices[type] || 0;
    
    // Add selected add-ons
    const selectedAddons = document.querySelectorAll('#addons-list input[type="checkbox"]:checked');
    selectedAddons.forEach(addon => {
        total += parseInt(addon.dataset.price);
    });
    
    // Add priority price
    const selectedPriority = document.querySelector('input[name="priority"]:checked');
    if (selectedPriority) {
        total += parseInt(selectedPriority.dataset.price);
    }
    
    document.getElementById('total-amount').textContent = '$' + total;
}

// Generate request summary
function generateRequestSummary() {
    const clientName = document.getElementById('req-client-name').value.trim();
    const commType = document.getElementById('req-comm-type').value;
    const charDesc = document.getElementById('req-character-desc').value.trim();
    
    if (!clientName || !commType || !charDesc) {
        alert('Please fill in all required fields!');
        return;
    }
    
    // Get selected add-ons
    const selectedAddons = [];
    document.querySelectorAll('#addons-list input[type="checkbox"]:checked').forEach(addon => {
        selectedAddons.push({
            name: addon.dataset.name,
            price: parseInt(addon.dataset.price)
        });
    });
    
    // Get priority
    const priority = document.querySelector('input[name="priority"]:checked');
    const priorityValue = priority.value;
    const priorityPrice = parseInt(priority.dataset.price);
    const priorityText = priority.parentElement.querySelector('.radio-label').textContent;
    
    // Get payment method
    const payment = document.querySelector('input[name="payment"]:checked');
    const paymentMethod = payment.value;
    
    // Get additional notes
    const additionalNotes = document.getElementById('req-additional-notes').value.trim();
    
    // Calculate total
    const typePrice = basePrices[commType];
    let total = typePrice;
    selectedAddons.forEach(addon => total += addon.price);
    total += priorityPrice;
    
    // Store request data
    currentRequestData = {
        client_name: clientName,
        commission_type: commType,
        character_description: charDesc,
        addons: selectedAddons,
        priority: priorityValue,
        payment_method: paymentMethod,
        additional_notes: additionalNotes,
        estimated_total: total
    };
    
    // Generate summary HTML
    const commTypeNames = {
        headshot: 'Headshot/Half Body',
        fullbody: 'Full Body',
        sketch: 'Sketch',
        reference_sheet: 'Reference Sheet'
    };
    
    const paymentNames = {
        paypal: 'PayPal',
        cashapp: 'CashApp',
        kofi: 'Ko-fi',
        giftcard: 'Gift Card'
    };
    
    let summaryHTML = `
        <div class="summary-section">
            <h3>Client Information</h3>
            <p><strong>Name:</strong> ${clientName}</p>
        </div>
        
        <div class="summary-section">
            <h3>Commission Details</h3>
            <p><strong>Type:</strong> ${commTypeNames[commType]} - $${typePrice}</p>
            <p><strong>Character Description:</strong></p>
            <p class="summary-description">${charDesc}</p>
        </div>
    `;
    
    if (selectedAddons.length > 0) {
        summaryHTML += `
            <div class="summary-section">
                <h3>Add-ons</h3>
                ${selectedAddons.map(addon => `
                    <p>• ${addon.name} - +$${addon.price}</p>
                `).join('')}
            </div>
        `;
    }
    
    summaryHTML += `
        <div class="summary-section">
            <h3>Priority & Payment</h3>
            <p><strong>Priority:</strong> ${priorityText}${priorityPrice > 0 ? ` - +$${priorityPrice}` : ''}</p>
            <p><strong>Payment Method:</strong> ${paymentNames[paymentMethod]}</p>
        </div>
    `;
    
    if (additionalNotes) {
        summaryHTML += `
            <div class="summary-section">
                <h3>Additional Notes</h3>
                <p class="summary-description">${additionalNotes}</p>
            </div>
        `;
    }
    
    summaryHTML += `
        <div class="summary-total">
            <h3>Estimated Total: <span class="total-highlight">$${total}</span></h3>
            <p class="total-disclaimer">This is an estimate. Final price may vary based on complexity.</p>
        </div>
    `;
    
    document.getElementById('summary-content').innerHTML = summaryHTML;
    document.getElementById('summary-modal').classList.add('active');
}

// Copy summary to clipboard
function copySummary() {
    const data = currentRequestData;
    
    const commTypeNames = {
        headshot: 'Headshot/Half Body',
        fullbody: 'Full Body',
        sketch: 'Sketch',
        reference_sheet: 'Reference Sheet'
    };
    
    const priorityNames = {
        normal: 'Normal Priority (1-5 weeks)',
        high: 'High Priority (1-2 weeks)',
        urgent: 'Urgent (Within 1 week)'
    };
    
    const paymentNames = {
        paypal: 'PayPal',
        cashapp: 'CashApp',
        kofi: 'Ko-fi',
        giftcard: 'Gift Card'
    };
    
    let text = `═══════════════════════════════
    COMMISSION REQUEST SUMMARY
═══════════════════════════════

CLIENT: ${data.client_name}

COMMISSION TYPE: ${commTypeNames[data.commission_type]}
Base Price: $${basePrices[data.commission_type]}

CHARACTER DESCRIPTION:
${data.character_description}
`;
    
    if (data.addons.length > 0) {
        text += `\nADD-ONS:\n`;
        data.addons.forEach(addon => {
            text += `• ${addon.name} - +$${addon.price}\n`;
        });
    }
    
    text += `\nPRIORITY: ${priorityNames[data.priority]}`;
    
    const priorityPrices = { normal: 0, high: 15, urgent: 30 };
    if (priorityPrices[data.priority] > 0) {
        text += ` - +$${priorityPrices[data.priority]}`;
    }
    
    text += `\n\nPAYMENT METHOD: ${paymentNames[data.payment_method]}`;
    
    if (data.additional_notes) {
        text += `\n\nADDITIONAL NOTES:\n${data.additional_notes}`;
    }
    
    text += `\n\n═══════════════════════════════
ESTIMATED TOTAL: $${data.estimated_total}
═══════════════════════════════
(Final price may vary based on complexity)`;
    
    navigator.clipboard.writeText(text).then(() => {
        alert('Summary copied to clipboard! You can now paste it in Discord or email.');
    }).catch(err => {
        console.error('Failed to copy:', err);
        alert('Failed to copy. Please try again.');
    });
}

// Submit request to database
async function submitRequest() {
    if (typeof supabase === 'undefined' || typeof supabase.from !== 'function') {
        console.error('Supabase client not initialized; cannot submit request.');
        alert('Unable to submit request right now. Please try again later or contact me directly.');
        return;
    }

    try {
        const { error } = await supabase
            .from('commission_requests')
            .insert({
                client_name: currentRequestData.client_name,
                commission_type: currentRequestData.commission_type,
                character_description: currentRequestData.character_description,
                addons: currentRequestData.addons,
                priority: currentRequestData.priority,
                payment_method: currentRequestData.payment_method,
                additional_notes: currentRequestData.additional_notes,
                estimated_total: currentRequestData.estimated_total,
                status: 'pending'
            });
        
        if (error) throw error;
        
        closeSummary();
        document.getElementById('success-modal').classList.add('active');
        
        setTimeout(() => {
            document.getElementById('success-modal').classList.remove('active');
        }, 3000);
        
    } catch (error) {
        console.error('Error submitting request:', error);
        alert('Error submitting request. Please try again or contact me directly.');
    }
}

// Close modals
function closeSummary() {
    document.getElementById('summary-modal').classList.remove('active');
}