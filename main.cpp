#include <iostream>
#include <vector>
#include <string>
#include <fstream>
#include <sstream>
#include <algorithm>
#include <ctime>
#include <iomanip>

using namespace std;

struct Account {
    int accNo;
    string name;
    float balance;
};

string getCurrentTime() {
    time_t now = time(0);
    tm* ltm = localtime(&now);
    char buffer[80];
    strftime(buffer, sizeof(buffer), "%Y-%m-%d %H:%M:%S", ltm);
    return string(buffer);
}

void logTransaction(const string& type, int accNo1, int accNo2, float amount, const string& details) {
    ofstream file("transactions.txt", ios::app);
    if (file.is_open()) {
        file << getCurrentTime() << " | " << type << " | Acc1: " << accNo1 << " | Acc2: " << accNo2 << " | Amount: $" << amount << " | " << details << "\n";
        file.close();
    }
}

class Bank {
private:
    vector<Account> accounts;
public:
    Bank() {
        loadAccounts();
    }
    ~Bank() {
        saveAccounts();
    }
    void loadAccounts() {
        ifstream file("accounts.txt");
        string line;
        while (getline(file, line)) {
            stringstream ss(line);
            Account acc;
            if (ss >> acc.accNo) {
                string rest;
                getline(ss, rest);
                size_t pos = rest.find_last_of(' ');
                if (pos != string::npos) {
                    try {
                        acc.balance = stof(rest.substr(pos + 1));
                        acc.name = rest.substr(0, pos);
                        // Trim
                        size_t start = acc.name.find_first_not_of(" \t");
                        if (start != string::npos) {
                            acc.name = acc.name.substr(start);
                        }
                        size_t end = acc.name.find_last_not_of(" \t");
                        if (end != string::npos) {
                            acc.name = acc.name.substr(0, end + 1);
                        }
                        accounts.push_back(acc);
                    } catch (...) {}
                }
            }
        }
        file.close();
    }
    void saveAccounts() {
        ofstream file("accounts.txt");
        for (const auto& acc : accounts) {
            file << acc.accNo << " " << acc.name << " " << acc.balance << "\n";
        }
        file.close();
    }
    bool accountExists(int accNo) {
        for (const auto& acc : accounts) {
            if (acc.accNo == accNo) return true;
        }
        return false;
    }
    vector<Account>& getAccounts() {
        return accounts;
    }
    void deleteAccount(int accNo) {
        auto it = remove_if(accounts.begin(), accounts.end(), [accNo](const Account& acc) {
            return acc.accNo == accNo;
        });
        if (it != accounts.end()) {
            accounts.erase(it, accounts.end());
            logTransaction("DELETE", accNo, 0, 0.0, "Account closed");
            cout << "Account " << accNo << " successfully deleted.\n";
            saveAccounts();
        } else {
            cout << "Error: Account not found!\n";
        }
    }
    void applyInterest(float rate) {
        for (auto& acc : accounts) {
            float interest = acc.balance * (rate / 100.0);
            acc.balance += interest;
        }
        logTransaction("INTEREST", 0, 0, 0.0, "Applied " + to_string(rate) + "% interest to all accounts");
        cout << "Successfully applied " << rate << "% interest to all accounts!\n";
        saveAccounts();
    }
};

void showMenu() {
    cout << "\n--- Bank Management System ---\n";
    cout << "1. Create Account\n";
    cout << "2. View Accounts\n";
    cout << "3. Deposit\n";
    cout << "4. Withdraw\n";
    cout << "5. Transfer Funds\n";
    cout << "6. Apply Interest Yield (5%)\n";
    cout << "7. Delete Account\n";
    cout << "8. Exit\n";
    cout << "Enter choice: ";
}

int main() {
    Bank bank;
    int choice;

    while (true) {
        showMenu();
        if (!(cin >> choice)) {
            cin.clear();
            cin.ignore(10000, '\n');
            cout << "Invalid input. Please enter a number.\n";
            continue;
        }

        if (choice == 1) {
            int accNo;
            string name;
            float balance;
            cout << "Enter Account Number: ";
            cin >> accNo;
            if (bank.accountExists(accNo)) {
                cout << "Error: Account number already exists!\n";
                continue;
            }
            cout << "Enter Name: ";
            cin.ignore();
            getline(cin, name);
            cout << "Enter Initial Balance: ";
            cin >> balance;
            if (balance < 0) {
                cout << "Error: Initial balance cannot be negative!\n";
                continue;
            }
            Account acc = {accNo, name, balance};
            bank.getAccounts().push_back(acc);
            logTransaction("CREATE", accNo, 0, balance, "Account created");
            cout << "Account Created Successfully!\n";
        } else if (choice == 2) {
            auto& accounts = bank.getAccounts();
            if (accounts.empty()) {
                cout << "No accounts found.\n";
            } else {
                cout << "Acc No\tName\t\tBalance\n";
                cout << "------\t----\t\t-------\n";
                for (const auto& acc : accounts) {
                    cout << acc.accNo << "\t" << acc.name << "\t\t$" << fixed << setprecision(2) << acc.balance << "\n";
                }
            }
        } else if (choice == 3) {
            int accNo;
            float amount;
            cout << "Enter Account Number: ";
            cin >> accNo;
            auto& accounts = bank.getAccounts();
            auto it = find_if(accounts.begin(), accounts.end(), [accNo](const Account& acc) {
                return acc.accNo == accNo;
            });
            if (it == accounts.end()) {
                cout << "Error: Account not found!\n";
                continue;
            }
            cout << "Enter Deposit Amount: ";
            cin >> amount;
            if (amount <= 0) {
                cout << "Error: Deposit amount must be positive!\n";
                continue;
            }
            it->balance += amount;
            logTransaction("DEPOSIT", accNo, 0, amount, "Deposit successful");
            cout << "Deposit successful. New balance: $" << fixed << setprecision(2) << it->balance << "\n";
        } else if (choice == 4) {
            int accNo;
            float amount;
            cout << "Enter Account Number: ";
            cin >> accNo;
            auto& accounts = bank.getAccounts();
            auto it = find_if(accounts.begin(), accounts.end(), [accNo](const Account& acc) {
                return acc.accNo == accNo;
            });
            if (it == accounts.end()) {
                cout << "Error: Account not found!\n";
                continue;
            }
            cout << "Enter Withdrawal Amount: ";
            cin >> amount;
            if (amount <= 0) {
                cout << "Error: Withdrawal amount must be positive!\n";
                continue;
            }
            if (amount > it->balance) {
                cout << "Error: Insufficient balance!\n";
                continue;
            }
            it->balance -= amount;
            logTransaction("WITHDRAW", accNo, 0, amount, "Withdrawal successful");
            cout << "Withdrawal successful. New balance: $" << fixed << setprecision(2) << it->balance << "\n";
        } else if (choice == 5) {
            int fromAcc, toAcc;
            float amount;
            cout << "Enter Sender Account Number: ";
            cin >> fromAcc;
            cout << "Enter Receiver Account Number: ";
            cin >> toAcc;
            cout << "Enter Amount to Transfer: ";
            cin >> amount;

            auto& accounts = bank.getAccounts();
            auto fromIt = find_if(accounts.begin(), accounts.end(), [fromAcc](const Account& acc) { return acc.accNo == fromAcc; });
            auto toIt = find_if(accounts.begin(), accounts.end(), [toAcc](const Account& acc) { return acc.accNo == toAcc; });

            if (fromIt == accounts.end() || toIt == accounts.end()) {
                cout << "Error: One or both accounts not found!\n";
                continue;
            }
            if (amount <= 0) {
                cout << "Error: Transfer amount must be positive!\n";
                continue;
            }
            if (amount > fromIt->balance) {
                cout << "Error: Insufficient balance in sender account!\n";
                continue;
            }

            fromIt->balance -= amount;
            toIt->balance += amount;
            logTransaction("TRANSFER", fromAcc, toAcc, amount, "Funds transferred");
            cout << "Transfer successful!\n";
        } else if (choice == 6) {
            bank.applyInterest(5.0f);
        } else if (choice == 7) {
            int accNo;
            cout << "Enter Account Number to Delete: ";
            cin >> accNo;
            bank.deleteAccount(accNo);
        } else if (choice == 8) {
            cout << "Exiting...\n";
            break;
        } else {
            cout << "Invalid choice. Please try again.\n";
        }
    }

    return 0;
}