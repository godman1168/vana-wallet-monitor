// Set env vars before importing module
process.env.TELEGRAM_BOT_TOKEN = 'test-bot-token';
process.env.TELEGRAM_CHAT_ID = 'test-chat-id';

import { sendTelegramMessage, sendWarningAlert, sendDailySummary, sendErrorAlert } from '@/lib/telegram';

global.fetch = jest.fn();

describe('telegram', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('sendTelegramMessage', () => {
        it('should send message to Telegram API and return true on success', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ ok: true }),
            });

            const result = await sendTelegramMessage('Hello World');

            expect(result).toBe(true);
            expect(global.fetch).toHaveBeenCalledWith(
                'https://api.telegram.org/bottest-bot-token/sendMessage',
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        chat_id: 'test-chat-id',
                        text: 'Hello World',
                        parse_mode: 'HTML',
                    }),
                }
            );
        });

        it('should return false when Telegram API returns not ok', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ ok: false }),
            });

            const result = await sendTelegramMessage('Hello');
            expect(result).toBe(false);
        });

        it('should return false on fetch error', async () => {
            (global.fetch as jest.Mock).mockRejectedValue(new Error('Network error'));

            const result = await sendTelegramMessage('Hello');
            expect(result).toBe(false);
        });
    });

    describe('sendWarningAlert', () => {
        it('should format and send warning message', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ ok: true }),
            });

            const result = await sendWarningAlert('Wallet-1', 'No TX for 2 hours');
            expect(result).toBe(true);

            const callBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
            expect(callBody.text).toContain('PERINGATAN WALLET');
            expect(callBody.text).toContain('Wallet-1');
            expect(callBody.text).toContain('No TX for 2 hours');
        });
    });

    describe('sendDailySummary', () => {
        it('should format and send daily summary message', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ ok: true }),
            });

            const result = await sendDailySummary(10, 150.5678, 8, 2);
            expect(result).toBe(true);

            const callBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
            expect(callBody.text).toContain('LAPORAN HARIAN VANA MINER');
            expect(callBody.text).toContain('10');
            expect(callBody.text).toContain('150.5678');
            expect(callBody.text).toContain('8');
            expect(callBody.text).toContain('2');
        });
    });

    describe('sendErrorAlert', () => {
        it('should format and send error alert message', async () => {
            (global.fetch as jest.Mock).mockResolvedValue({
                json: jest.fn().mockResolvedValue({ ok: true }),
            });

            const result = await sendErrorAlert('Wallet-2', 'Connection timeout');
            expect(result).toBe(true);

            const callBody = JSON.parse((global.fetch as jest.Mock).mock.calls[0][1].body);
            expect(callBody.text).toContain('ERROR WALLET');
            expect(callBody.text).toContain('Wallet-2');
            expect(callBody.text).toContain('Connection timeout');
        });
    });
});
