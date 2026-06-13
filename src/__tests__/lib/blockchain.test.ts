import { getBalance, getTransactions } from '@/lib/blockchain';
import Web3 from 'web3';

// Mock Web3
jest.mock('web3', () => {
    return jest.fn().mockImplementation(() => ({
        eth: {
            Contract: jest.fn().mockImplementation(() => ({
                methods: {
                    balanceOf: jest.fn().mockReturnValue({
                        call: jest.fn(),
                    }),
                },
            })),
        },
        utils: {
            fromWei: jest.fn(),
        },
    }));
});

// Mock global fetch
global.fetch = jest.fn();

const MockWeb3 = Web3 as jest.MockedClass<typeof Web3>;

describe('blockchain', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('getBalance', () => {
        it('should return balance from the first successful RPC endpoint', async () => {
            const mockCall = jest.fn().mockResolvedValue('1000000000000000000');
            const mockFromWei = jest.fn().mockReturnValue('1.0');

            MockWeb3.mockImplementation(() => ({
                eth: {
                    Contract: jest.fn().mockImplementation(() => ({
                        methods: {
                            balanceOf: jest.fn().mockReturnValue({
                                call: mockCall,
                            }),
                        },
                    })),
                },
                utils: {
                    fromWei: mockFromWei,
                },
            }) as unknown as InstanceType<typeof Web3>);

            const balance = await getBalance('0x1234567890abcdef1234567890abcdef12345678');
            expect(balance).toBe(1.0);
            expect(mockFromWei).toHaveBeenCalledWith('1000000000000000000', 'ether');
        });

        it('should try next RPC endpoint on failure', async () => {
            let callCount = 0;

            MockWeb3.mockImplementation(() => {
                callCount++;
                if (callCount === 1) {
                    return {
                        eth: {
                            Contract: jest.fn().mockImplementation(() => ({
                                methods: {
                                    balanceOf: jest.fn().mockReturnValue({
                                        call: jest.fn().mockRejectedValue(new Error('RPC error')),
                                    }),
                                },
                            })),
                        },
                        utils: { fromWei: jest.fn() },
                    } as unknown as InstanceType<typeof Web3>;
                }
                return {
                    eth: {
                        Contract: jest.fn().mockImplementation(() => ({
                            methods: {
                                balanceOf: jest.fn().mockReturnValue({
                                    call: jest.fn().mockResolvedValue('2000000000000000000'),
                                }),
                            },
                        })),
                    },
                    utils: {
                        fromWei: jest.fn().mockReturnValue('2.0'),
                    },
                } as unknown as InstanceType<typeof Web3>;
            });

            const balance = await getBalance('0x1234567890abcdef1234567890abcdef12345678');
            expect(balance).toBe(2.0);
        });

        it('should throw error when all RPC endpoints fail', async () => {
            MockWeb3.mockImplementation(() => ({
                eth: {
                    Contract: jest.fn().mockImplementation(() => ({
                        methods: {
                            balanceOf: jest.fn().mockReturnValue({
                                call: jest.fn().mockRejectedValue(new Error('RPC error')),
                            }),
                        },
                    })),
                },
                utils: { fromWei: jest.fn() },
            }) as unknown as InstanceType<typeof Web3>);

            await expect(
                getBalance('0x1234567890abcdef1234567890abcdef12345678')
            ).rejects.toThrow('Failed to fetch balance from all RPC endpoints');
        });

        it('should handle null balance response', async () => {
            const mockFromWei = jest.fn().mockReturnValue('0');

            MockWeb3.mockImplementation(() => ({
                eth: {
                    Contract: jest.fn().mockImplementation(() => ({
                        methods: {
                            balanceOf: jest.fn().mockReturnValue({
                                call: jest.fn().mockResolvedValue(null),
                            }),
                        },
                    })),
                },
                utils: {
                    fromWei: mockFromWei,
                },
            }) as unknown as InstanceType<typeof Web3>);

            const balance = await getBalance('0x1234567890abcdef1234567890abcdef12345678');
            expect(balance).toBe(0);
            expect(mockFromWei).toHaveBeenCalledWith('0', 'ether');
        });
    });

    describe('getTransactions', () => {
        it('should return filtered and mapped transactions', async () => {
            const address = '0xabcdef1234567890abcdef1234567890abcdef12';
            const mockResponse = {
                status: '1',
                result: [
                    {
                        hash: '0xhash1',
                        value: '1000000000000000000',
                        timeStamp: '1700000000',
                        from: '0xsender',
                        to: address,
                    },
                    {
                        hash: '0xhash2',
                        value: '500000000000000000',
                        timeStamp: '1700001000',
                        from: address,
                        to: '0xother',
                    },
                ],
            };

            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue(mockResponse),
            });

            const txs = await getTransactions(address);

            expect(txs).toHaveLength(1);
            expect(txs[0]).toEqual({
                hash: '0xhash1',
                value: 1.0,
                timestamp: 1700000000,
                from: '0xsender',
                to: address,
            });
        });

        it('should return empty array when status is not 1', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ status: '0', result: null }),
            });

            const txs = await getTransactions('0xabcdef1234567890abcdef1234567890abcdef12');
            expect(txs).toEqual([]);
        });

        it('should return empty array on fetch error', async () => {
            (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

            const txs = await getTransactions('0xabcdef1234567890abcdef1234567890abcdef12');
            expect(txs).toEqual([]);
        });

        it('should be case-insensitive when filtering by address', async () => {
            const address = '0xAbCdEf1234567890AbCdEf1234567890AbCdEf12';
            const mockResponse = {
                status: '1',
                result: [
                    {
                        hash: '0xhash1',
                        value: '1000000000000000000',
                        timeStamp: '1700000000',
                        from: '0xsender',
                        to: '0xabcdef1234567890abcdef1234567890abcdef12',
                    },
                ],
            };

            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue(mockResponse),
            });

            const txs = await getTransactions(address);
            expect(txs).toHaveLength(1);
        });
    });
});
