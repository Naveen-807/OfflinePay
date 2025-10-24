import os
import time
from web3 import Web3
import requests
from dotenv import load_dotenv

load_dotenv()

# Setup
w3 = Web3(Web3.HTTPProvider(os.getenv('SEPOLIA_RPC_URL')))
sbt_address = Web3.to_checksum_address(os.getenv('SBT_CONTRACT_ADDRESS'))

SBT_ABI = [
    {
        "inputs": [{"name": "owner", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    }
]

sbt_contract = w3.eth.contract(address=sbt_address, abi=SBT_ABI)

# Track balances
tracked_users = {}

def check_new_mints():
    """Monitor SBT contract for new mints"""
    print("🤖 AI Agent monitoring for new credit badges...")
    
    while True:
        try:
            # In production, query your database for users
            # For demo, we'll check a specific address
            user_address = os.getenv('TEST_USER_ADDRESS')
            
            if user_address:
                user_address = Web3.to_checksum_address(user_address)
                current_balance = sbt_contract.functions.balanceOf(user_address).call()
                
                previous_balance = tracked_users.get(user_address, 0)
                
                if current_balance > previous_balance:
                    print(f"✅ New SBT detected for {user_address}!")
                    send_loan_offer(user_address)
                    tracked_users[user_address] = current_balance
            
            time.sleep(10)  # Check every 10 seconds
            
        except Exception as e:
            print(f"❌ Error: {e}")
            time.sleep(10)

def send_loan_offer(user_address):
    """Send loan offer SMS via backend"""
    try:
        # Query backend for user phone number
        backend_url = os.getenv('BACKEND_URL')
        response = requests.get(f"{backend_url}/user/{user_address}")
        phone_number = response.json()['phoneNumber']
        
        # Send SMS
        message = "🎉 Congratulations! You've earned a credit badge. You're now eligible for a microloan of up to $50 at 5% interest. Reply LOAN to apply."
        
        requests.post(f"{backend_url}/sms/send", json={
            'to': phone_number,
            'body': message
        })
        
        print(f"📱 Loan offer sent to {phone_number}")
        
    except Exception as e:
        print(f"❌ Failed to send offer: {e}")

if __name__ == '__main__':
    check_new_mints()
