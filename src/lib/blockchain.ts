import Web3 from 'web3';

const RPC_ENDPOINTS = [
    'https://rpc.vana.org',
    'https://rpc.satori.vana.org',
];

const CONTRACT_ADDRESS = process.env.VANA_CONTRACT_ADDRESS || '0x0CC1Bc0131DD9782e65ca0319Cd3a60eBA3a932d';

const ABI = [
    {
        constant: true,
        inputs: [{ name: '_owner', type: 'address' }],
        name: 'balanceOf',
        outputs: [{ name: 'balance', type: 'uint256' }],
        type: 'function',
    },
];

export async function getBalance(address: string): Promise<number> {
    for (const rpc of RPC_ENDPOINTS) {
        try {
            const web3 = new Web3(rpc);
            const contract = new web3.eth.Contract(ABI, CONTRACT_ADDRESS);
            const balance = await contract.methods.balanceOf(address).call();
            const balanceStr = balance?.toString() || '0';
            return parseFloat(web3.utils.fromWei(balanceStr, 'ether'));
        } catch (error) {
            console.error(`Error fetching balance from ${rpc}:`, error);
            continue;
        }
    }
    throw new Error('Failed to fetch balance from all RPC endpoints');
}

export async function getTransactions(address: string): Promise<Transaction[]> {
    try {
        const url = `https://vanascan.io/api?module=account&action=tokentx&contractaddress=${CONTRACT_ADDRESS}&address=${address}&page=1&offset=100&sort=desc`;
        const response = await fetch(url, { next: { revalidate: 60 } });
        const data = await response.json();

        if (data.status === '1' && data.result) {
            return data.result
                .filter((tx: RawTransaction) => tx.to.toLowerCase() === address.toLowerCase())
                .map((tx: RawTransaction) => ({
                    hash: tx.hash,
                    value: parseFloat(tx.value) / 1e18,
                    timestamp: parseInt(tx.timeStamp),
                    from: tx.from,
                    to: tx.to,
                }));
        }
        return [];
    } catch (error) {
        console.error('Error fetching transactions:', error);
        return [];
    }
}

interface Transaction {
    hash: string;
    value: number;
    timestamp: number;
    from: string;
    to: string;
}

interface RawTransaction {
    hash: string;
    value: string;
    timeStamp: string;
    from: string;
    to: string;
}
