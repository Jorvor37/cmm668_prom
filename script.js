document.addEventListener('DOMContentLoaded', () => {
    // Mobile Menu State
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const closeMenuBtn = document.querySelector('.close-menu-btn');
    const mobileMenu = document.querySelector('.mobile-menu');
    const mobileLinks = document.querySelectorAll('.mobile-link');

    // Modal State
    const checkoutModal = document.getElementById('checkoutModal');
    const successModal = document.querySelector('#successModal');
    const checkoutForm = document.getElementById('checkoutForm');

    // Checkout Elements
    const ticketTypeDisplay = document.getElementById('ticketTypeDisplay');
    const ticketPriceDisplay = document.getElementById('ticketPriceDisplay');
    const totalPriceDisplay = document.getElementById('totalPriceDisplay');
    const qrAmountDisplay = document.getElementById('qrAmountDisplay'); // New element

    // File Upload Elements
    const transferSlipInput = document.getElementById('transferSlip');
    const fileNameDisplay = document.getElementById('fileName');

    // --------------------------------------------------------------------------
    // Navigation Logic
    // --------------------------------------------------------------------------
    function toggleMenu() {
        mobileMenu.classList.toggle('active');
        document.body.style.overflow = mobileMenu.classList.contains('active') ? 'hidden' : '';
    }

    mobileMenuBtn.addEventListener('click', toggleMenu);
    closeMenuBtn.addEventListener('click', toggleMenu);

    mobileLinks.forEach(link => {
        link.addEventListener('click', toggleMenu);
    });

    // --------------------------------------------------------------------------
    // File Upload Logic
    // --------------------------------------------------------------------------
    if (transferSlipInput) {
        transferSlipInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                fileNameDisplay.textContent = e.target.files[0].name;
                fileNameDisplay.style.color = 'var(--color-primary)';
            } else {
                fileNameDisplay.textContent = 'No file chosen';
                fileNameDisplay.style.color = '';
            }
        });
    }

    // --------------------------------------------------------------------------
    // Checkout Logic
    // --------------------------------------------------------------------------
    window.openCheckout = (planName, price) => {
        // Update Modal Details
        ticketTypeDisplay.textContent = `${planName} Ticket`;
        const formattedPrice = `฿${price.toFixed(2)}`; // Changed to Thai Baht
        ticketPriceDisplay.textContent = formattedPrice;
        totalPriceDisplay.textContent = formattedPrice;
        if (qrAmountDisplay) qrAmountDisplay.textContent = formattedPrice;

        // Open Modal
        checkoutModal.classList.add('active');
        document.body.style.overflow = 'hidden';
    };

    window.closeCheckout = () => {
        checkoutModal.classList.remove('active');
        document.body.style.overflow = '';
        checkoutForm.reset();
        fileNameDisplay.textContent = 'No file chosen'; // Reset file name
    };

    window.closeSuccess = () => {
        successModal.classList.remove('active');
    };

    // Close on background click
    checkoutModal.addEventListener('click', (e) => {
        if (e.target === checkoutModal) closeCheckout();
    });

    // --------------------------------------------------------------------------
    // Form Submission (Connected to Google Sheets)
    // --------------------------------------------------------------------------
    const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbyw6HjUSytLYxP-6WDWK0Vj77bf-An85HJf4zRLo7XBkZbjui43WmSbwuzMFvzyInAhQA/exec';

    checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const btn = checkoutForm.querySelector('button[type="submit"]');
        const originalText = btn.innerHTML;

        // 1. Show Loading State
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending Order...';

        // 2. Gather Data
        const formData = {
            ticketType: ticketTypeDisplay.textContent.replace(' Ticket', ''),
            amount: ticketPriceDisplay.textContent,
            name: document.querySelector('input[placeholder="First Name"]').value + ' ' + document.querySelector('input[placeholder="Last Name"]').value,
            studentID: document.querySelector('input[placeholder="Student ID"]').value,
            email: document.querySelector('input[placeholder="School Email"]').value,
            transferTime: document.querySelector('.time-input').value,
            refDigits: document.querySelector('input[placeholder="e.g. 1234"]').value,
            // File data will be added after reading
            fileData: null,
            fileName: null
        };

        // 3. Read File & Send
        const fileInput = document.getElementById('transferSlip');
        if (fileInput.files.length > 0) {
            const file = fileInput.files[0];
            const reader = new FileReader();

            reader.onload = function (event) {
                formData.fileData = event.target.result; // Base64 string
                formData.fileName = file.name;
                sendToGoogleSheet(formData, btn, originalText);
            };

            reader.readAsDataURL(file);
        } else {
            // Should be required, but just in case
            sendToGoogleSheet(formData, btn, originalText);
        }
    });

    function sendToGoogleSheet(data, btn, originalText) {
        // Use 'no-cors' mode for Google Apps Script to avoid CORS errors in browser
        // Note: We won't get a readable JSON response in no-cors, but the request will succeed.
        // We assume success if no network error occurs.
        fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        })
            .then(() => {
                // In no-cors, we can't read the response, so we interpret completion as success
                closeCheckout();
                successModal.classList.add('active');
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Something went wrong. Please check your connection or contact the committee.');
            })
            .finally(() => {
                btn.innerHTML = originalText;
                btn.disabled = false;
            });
    }
});
