const API_URL = 'http://localhost:3000/api';

// Tab Navigation
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        
        tab.classList.add('active');
        const target = tab.getAttribute('data-target');
        document.getElementById(target).classList.add('active');

        if (target === 'view') {
            fetchAccounts();
        } else if (target === 'history') {
            fetchHistory();
        }
    });
});

// Toast Notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Fetch Accounts
async function fetchAccounts() {
    try {
        const response = await fetch(`${API_URL}/accounts`);
        const accounts = await response.json();
        
        const tbody = document.querySelector('#accountsTable tbody');
        tbody.innerHTML = '';
        
        if (accounts.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No accounts found.</td></tr>';
            return;
        }

        accounts.forEach(acc => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${acc.accNo}</td>
                <td>${acc.name}</td>
                <td>$${acc.balance.toFixed(2)}</td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        showToast('Error fetching accounts', 'error');
    }
}

// Fetch History
async function fetchHistory() {
    try {
        const response = await fetch(`${API_URL}/transactions`);
        const history = await response.json();
        
        const list = document.getElementById('historyList');
        list.innerHTML = '';
        
        if (history.length === 0) {
            list.innerHTML = '<li>No transactions found.</li>';
            return;
        }

        history.forEach(log => {
            const li = document.createElement('li');
            li.textContent = log;
            list.appendChild(li);
        });
    } catch (error) {
        showToast('Error fetching history', 'error');
    }
}

// Create Account
document.getElementById('createForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = document.getElementById('c_accNo').value;
    const name = document.getElementById('c_name').value;
    const balance = document.getElementById('c_balance').value;

    try {
        const res = await fetch(`${API_URL}/accounts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accNo, name, balance })
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast('Account Created Successfully!');
            e.target.reset();
        } else {
            showToast(data.error || 'Error creating account', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Deposit
document.getElementById('depositForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = document.getElementById('d_accNo').value;
    const amount = document.getElementById('d_amount').value;

    try {
        const res = await fetch(`${API_URL}/accounts/deposit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accNo, amount })
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Deposit Successful! New Balance: $${data.balance.toFixed(2)}`);
            e.target.reset();
        } else {
            showToast(data.error || 'Error making deposit', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Withdraw
document.getElementById('withdrawForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = document.getElementById('w_accNo').value;
    const amount = document.getElementById('w_amount').value;

    try {
        const res = await fetch(`${API_URL}/accounts/withdraw`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accNo, amount })
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Withdrawal Successful! New Balance: $${data.balance.toFixed(2)}`);
            e.target.reset();
        } else {
            showToast(data.error || 'Error making withdrawal', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Transfer
document.getElementById('transferForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fromAcc = document.getElementById('t_fromAcc').value;
    const toAcc = document.getElementById('t_toAcc').value;
    const amount = document.getElementById('t_amount').value;

    try {
        const res = await fetch(`${API_URL}/accounts/transfer`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fromAcc, toAcc, amount })
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Transfer Successful!`);
            e.target.reset();
        } else {
            showToast(data.error || 'Error making transfer', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Close Account
document.getElementById('closeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const accNo = document.getElementById('del_accNo').value;

    if (!confirm('Are you sure you want to delete this account? This action cannot be undone.')) {
        return;
    }

    try {
        const res = await fetch(`${API_URL}/accounts/${accNo}`, {
            method: 'DELETE'
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Account successfully deleted!`);
            e.target.reset();
        } else {
            showToast(data.error || 'Error deleting account', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Apply Interest Yield
document.getElementById('btnInterest').addEventListener('click', async () => {
    if (!confirm('This will apply 5% interest to all accounts. Proceed?')) {
        return;
    }

    try {
        const res = await fetch(`${API_URL}/accounts/interest`, {
            method: 'POST'
        });
        const data = await res.json();
        
        if (res.ok) {
            showToast(`Successfully applied 5% interest yield!`);
            if (document.getElementById('view').classList.contains('active')) {
                fetchAccounts();
            }
        } else {
            showToast(data.error || 'Error applying interest', 'error');
        }
    } catch (error) {
        showToast('Network error', 'error');
    }
});

// Initial fetch
fetchAccounts();
