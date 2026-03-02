/* =========================================
   1. GLOBAL STATE MANAGEMENT
   ========================================= */
// We store the current user's Reg Number here after login
let currentUserRegNo = "";
let currentSelectedHostel = "";
let currentSelection = null; // Will hold {room: "101", bedIndex: 1}

// DEFAULT DATABASE (The "Fake" Data)
// If the lecturer opens this for the first time, they will see these rooms
const defaultHostelData = {
    "Hall A": {
        "Room 101": [true, false, true, false], // true = taken, false = free
        "Room 102": [false, false, false, false],
        "Room 103": [true, true, true, true], // Full room
        "Room 104": [false, true, false, true]
    },
    "Hall C": {
        "Room 201": [false, false, false, false],
        "Room 202": [true, true, false, false],
        "Room 203": [true, true, true, true]
    },
    "NDDC": {
        "Suite A": [true], // Single room suites
        "Suite B": [false],
        "Suite C": [false]
    }
};

/* =========================================
   2. INITIALIZATION (The "Database" Check)
   ========================================= */
// When the page loads, check if we have data. If not, load the default.
document.addEventListener('DOMContentLoaded', () => {
    if (!localStorage.getItem('futoHostelData')) {
        console.log("Initializing new database...");
        localStorage.setItem('futoHostelData', JSON.stringify(defaultHostelData));
    }
    
    // Attach Event Listener to Login Form
    document.getElementById('login-form').addEventListener('submit', handleLogin);
});

/* =========================================
   3. NAVIGATION LOGIC
   ========================================= */
function handleLogin(e) {
    e.preventDefault(); // Stop page refresh
    
    const regInput = document.getElementById('reg-no').value;
    if(regInput.trim() === "") {
        alert("Please enter a Reg Number!");
        return;
    }

    // Save User & Switch Screens
    currentUserRegNo = regInput;
    document.getElementById('user-display').innerText = `User: ${currentUserRegNo}`;
    
    // Hide Login, Show Dashboard
    document.getElementById('login-section').classList.add('d-none');
    document.getElementById('dashboard-section').classList.remove('d-none');
}

function logout() {
    location.reload(); // Simple refresh to clear session
}

function backToDashboard() {
    document.getElementById('room-section').classList.add('d-none');
    document.getElementById('dashboard-section').classList.remove('d-none');
    currentSelection = null; // Clear any pending selection
}

/* =========================================
   4. CORE LOGIC: OPEN HOSTEL & RENDER BEDS
   ========================================= */
function openHostel(hostelName) {
    currentSelectedHostel = hostelName;
    
    // Update Header
    document.getElementById('selected-hostel-name').innerText = `${hostelName} - Room Selection`;
    
    // Switch Screens
    document.getElementById('dashboard-section').classList.add('d-none');
    document.getElementById('room-section').classList.remove('d-none');

    // Load Data & Render
    renderRooms(hostelName);
}

function renderRooms(hostelName) {
    const data = JSON.parse(localStorage.getItem('futoHostelData'));
    const hostelRooms = data[hostelName];
    const container = document.getElementById('rooms-container');
    
    container.innerHTML = ""; // Clear previous

    // Loop through every room in this hostel
    for (const [roomNumber, beds] of Object.entries(hostelRooms)) {
        
        // Create Room Card HTML
        let bedsHtml = "";
        
        beds.forEach((isTaken, index) => {
            const bedNumber = index + 1;
            
            if (isTaken) {
                // RED BED (Occupied)
                bedsHtml += `
                    <div class="bed-item occupied" title="Occupied by another student">
                        <i class="fa-solid fa-bed fa-2x"></i>
                        <span class="bed-label">Bed ${bedNumber}</span>
                    </div>
                `;
            } else {
                // GREEN BED (Available)
                // We add an onclick handler here to trigger selection
                bedsHtml += `
                    <div class="bed-item available" onclick="selectBed(this, '${roomNumber}', ${index})" id="bed-${roomNumber}-${index}">
                        <i class="fa-solid fa-bed fa-2x"></i>
                        <span class="bed-label">Bed ${bedNumber}</span>
                    </div>
                `;
            }
        });

        // Inject into the room container
        const roomHtml = `
            <div class="col-md-6">
                <div class="room-container">
                    <div class="room-title">
                        <i class="fa-regular fa-building me-1"></i> ${roomNumber}
                    </div>
                    <div class="bed-grid">
                        ${bedsHtml}
                    </div>
                </div>
            </div>
        `;
        container.innerHTML += roomHtml;
    }
    
    // Add a "Confirm Booking" button at the bottom
    container.innerHTML += `
        <div class="col-12 text-center mt-3">
            <button id="confirm-btn" class="btn btn-success btn-lg disabled" onclick="confirmBooking()">
                Confirm Selection <i class="fa-solid fa-check ms-2"></i>
            </button>
        </div>
    `;
}

/* =========================================
   5. INTERACTION: SELECTING A BED
   ========================================= */
function selectBed(element, roomNumber, bedIndex) {
    // 1. Deselect previous if exists
    const previous = document.querySelector('.bed-item.selected');
    if (previous) {
        previous.classList.remove('selected');
        previous.classList.add('available');
    }

    // 2. Select new one
    element.classList.remove('available');
    element.classList.add('selected');

    // 3. Save selection to state
    currentSelection = {
        room: roomNumber,
        index: bedIndex
    };

    // 4. Enable Confirm Button
    document.getElementById('confirm-btn').classList.remove('disabled');
}

/* =========================================
   6. TRANSACTION: CONFIRM & RECEIPT
   ========================================= */
function confirmBooking() {
    if (!currentSelection) return;

    // 1. Update Database (Set bed to true/occupied)
    const data = JSON.parse(localStorage.getItem('futoHostelData'));
    data[currentSelectedHostel][currentSelection.room][currentSelection.index] = true;
    
    // 2. Save back to LocalStorage
    localStorage.setItem('futoHostelData', JSON.stringify(data));

    // 3. Generate Receipt Data
    const receiptHtml = `
        <div class="border p-3 rounded bg-light text-start">
            <p><strong>Student Reg:</strong> ${currentUserRegNo}</p>
            <p><strong>Hostel:</strong> ${currentSelectedHostel}</p>
            <p><strong>Allocated Room:</strong> ${currentSelection.room}</p>
            <p><strong>Bed Number:</strong> ${currentSelection.index + 1}</p>
            <hr>
            <p class="small text-muted">Generated by FUTO SmartAlloc System</p>
            <p class="small text-muted">Date: ${new Date().toLocaleDateString()}</p>
        </div>
    `;

    document.getElementById('receipt-content').innerHTML = receiptHtml;

    // 4. Show Modal (Using Bootstrap JS API)
    const modal = new bootstrap.Modal(document.getElementById('receiptModal'));
    modal.show();

    // 5. Refresh Grid (So the bed turns Red behind the modal)
    renderRooms(currentSelectedHostel);
    currentSelection = null; // Reset
}