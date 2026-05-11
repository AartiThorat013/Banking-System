const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DB_FILE = path.join(__dirname, 'accounts.txt');
const LOG_FILE = path.join(__dirname, 'transactions.txt');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

function getCurrentTime() {
    const now = new Date();
    return now.toISOString().replace(/T/, ' ').replace(/\..+/, '');
}

function logTransaction(type, accNo1, accNo2, amount, details) {
    const logLine = `${getCurrentTime()} | ${type} | Acc1: ${accNo1} | Acc2: ${accNo2} | Amount: $${amount.toFixed(2)} | ${details}\n`;
    fs.appendFileSync(LOG_FILE, logLine);
}

function readAccounts() {
    if (!fs.existsSync(DB_FILE)) return [];
    const data = fs.readFileSync(DB_FILE, 'utf8');
    const lines = data.split('\n').filter(line => line.trim() !== '');
    const accounts = [];
    for (const line of lines) {
        const parts = line.trim().split(' ');
        if (parts.length >= 3) {
            const accNo = parseInt(parts[0]);
            const balance = parseFloat(parts[parts.length - 1]);
            const name = parts.slice(1, parts.length - 1).join(' ');
            accounts.push({ accNo, name, balance });
        }
    }
    return accounts;
}

function writeAccounts(accounts) {
    const lines = accounts.map(acc => `${acc.accNo} ${acc.name} ${acc.balance}`);
    fs.writeFileSync(DB_FILE, lines.join('\n') + '\n');
}

// Get accounts
app.get('/api/accounts', (req, res) => {
    res.json(readAccounts());
});

// Create
app.post('/api/accounts', (req, res) => {
    const { accNo, name, balance } = req.body;
    if (accNo == null || !name || balance == null) return res.status(400).json({ error: 'Missing fields' });
    const accounts = readAccounts();
    if (accounts.some(acc => acc.accNo === parseInt(accNo))) return res.status(400).json({ error: 'Account number exists' });
    if (parseFloat(balance) < 0) return res.status(400).json({ error: 'Initial balance cannot be negative' });
    
    accounts.push({ accNo: parseInt(accNo), name, balance: parseFloat(balance) });
    writeAccounts(accounts);
    logTransaction('CREATE', accNo, 0, parseFloat(balance), 'Account created');
    res.json({ success: true });
});

// Deposit
app.post('/api/accounts/deposit', (req, res) => {
    const { accNo, amount } = req.body;
    const accounts = readAccounts();
    const acc = accounts.find(a => a.accNo === parseInt(accNo));
    if (!acc) return res.status(404).json({ error: 'Account not found' });
    if (parseFloat(amount) <= 0) return res.status(400).json({ error: 'Deposit amount must be positive' });
    
    acc.balance += parseFloat(amount);
    writeAccounts(accounts);
    logTransaction('DEPOSIT', accNo, 0, parseFloat(amount), 'Deposit successful');
    res.json({ success: true, balance: acc.balance });
});

// Withdraw
app.post('/api/accounts/withdraw', (req, res) => {
    const { accNo, amount } = req.body;
    const accounts = readAccounts();
    const acc = accounts.find(a => a.accNo === parseInt(accNo));
    if (!acc) return res.status(404).json({ error: 'Account not found' });
    if (parseFloat(amount) <= 0) return res.status(400).json({ error: 'Amount must be positive' });
    if (parseFloat(amount) > acc.balance) return res.status(400).json({ error: 'Insufficient balance' });
    
    acc.balance -= parseFloat(amount);
    writeAccounts(accounts);
    logTransaction('WITHDRAW', accNo, 0, parseFloat(amount), 'Withdrawal successful');
    res.json({ success: true, balance: acc.balance });
});

// Delete Account
app.delete('/api/accounts/:accNo', (req, res) => {
    const accNo = parseInt(req.params.accNo);
    const accounts = readAccounts();
    const index = accounts.findIndex(a => a.accNo === accNo);
    if (index === -1) return res.status(404).json({ error: 'Account not found' });
    
    accounts.splice(index, 1);
    writeAccounts(accounts);
    logTransaction('DELETE', accNo, 0, 0, 'Account closed');
    res.json({ success: true });
});

// Transfer Funds
app.post('/api/accounts/transfer', (req, res) => {
    const { fromAcc, toAcc, amount } = req.body;
    const accounts = readAccounts();
    const sender = accounts.find(a => a.accNo === parseInt(fromAcc));
    const receiver = accounts.find(a => a.accNo === parseInt(toAcc));
    
    if (!sender || !receiver) return res.status(404).json({ error: 'One or both accounts not found' });
    if (parseFloat(amount) <= 0) return res.status(400).json({ error: 'Transfer amount must be positive' });
    if (parseFloat(amount) > sender.balance) return res.status(400).json({ error: 'Insufficient balance' });
    
    sender.balance -= parseFloat(amount);
    receiver.balance += parseFloat(amount);
    writeAccounts(accounts);
    logTransaction('TRANSFER', fromAcc, toAcc, parseFloat(amount), 'Funds transferred');
    res.json({ success: true });
});

// Apply Interest
app.post('/api/accounts/interest', (req, res) => {
    const accounts = readAccounts();
    accounts.forEach(acc => {
        acc.balance += acc.balance * 0.05;
    });
    writeAccounts(accounts);
    logTransaction('INTEREST', 0, 0, 0, 'Applied 5% interest to all accounts');
    res.json({ success: true });
});

// Get Transactions
app.get('/api/transactions', (req, res) => {
    if (!fs.existsSync(LOG_FILE)) return res.json([]);
    const data = fs.readFileSync(LOG_FILE, 'utf8');
    const lines = data.split('\n').filter(l => l.trim() !== '').reverse();
    res.json(lines);
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
