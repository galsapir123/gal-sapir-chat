import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { apiRequest, createConversation, sendMessage } from './api';

vi.mock('./api', () => ({
  apiRequest: vi.fn(),
  createConversation: vi.fn(),
  sendMessage: vi.fn(),
}));

const savedTurn = (id, content, reply) => ({
  id,
  messages: [
    { id: 1, role: 'user', content },
    { id: 2, role: 'assistant', content: reply },
  ],
});

beforeEach(() => {
  vi.resetAllMocks();
  window.location.hash = '#chat';
  Element.prototype.scrollIntoView = vi.fn();
  apiRequest.mockResolvedValue({ status: 'ok', database: 'mysql' });
  createConversation.mockResolvedValue({ id: 'conversation-1', messages: [] });
});

afterEach(cleanup);

describe('chat workflow', () => {
  it('sends a message, displays both sides, and keeps the conversation for a follow-up', async () => {
    const user = userEvent.setup();
    sendMessage.mockResolvedValueOnce(
      savedTurn('conversation-1', 'My name is Gal.', 'Hello, Gal.'),
    );
    render(<App />);
    await user.type(
      screen.getByRole('textbox', { name: 'Your message' }),
      'My name is Gal.',
    );
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    const log = screen.getByRole('log');
    await within(log).findByText('Hello, Gal.');
    expect(within(log).getByText('My name is Gal.')).toBeTruthy();
    expect(screen.getByRole('textbox').value).toBe('');

    sendMessage.mockResolvedValueOnce({
      id: 'conversation-1',
      messages: [
        ...savedTurn('conversation-1', 'My name is Gal.', 'Hello, Gal.')
          .messages,
        { id: 3, role: 'user', content: 'What is my name?' },
        { id: 4, role: 'assistant', content: 'Your name is Gal.' },
      ],
    });
    await user.type(screen.getByRole('textbox'), 'What is my name?{Enter}');
    await within(log).findByText('Your name is Gal.');
    expect(createConversation).toHaveBeenCalledTimes(1);
    expect(sendMessage).toHaveBeenLastCalledWith(
      'conversation-1',
      'What is my name?',
    );
    expect(within(log).getAllByRole('article').length).toBe(4);
  });

  it('starts another independent conversation and can reopen an earlier thread', async () => {
    const user = userEvent.setup();
    sendMessage.mockResolvedValueOnce(
      savedTurn('conversation-1', 'First thread', 'First reply'),
    );
    render(<App />);
    await user.type(screen.getByRole('textbox'), 'First thread{Enter}');
    await screen.findByText('First reply');
    await user.click(screen.getByRole('button', { name: /New conversation/ }));
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByText('First reply')).toBeNull();
    createConversation.mockResolvedValueOnce({
      id: 'conversation-2',
      messages: [],
    });
    sendMessage.mockResolvedValueOnce(
      savedTurn('conversation-2', 'Second thread', 'Second reply'),
    );
    await user.type(screen.getByRole('textbox'), 'Second thread{Enter}');
    await screen.findByText('Second reply');
    expect(sendMessage).toHaveBeenLastCalledWith(
      'conversation-2',
      'Second thread',
    );
    await user.click(screen.getByRole('button', { name: 'First thread' }));
    await screen.findByText('First reply');
    expect(screen.queryByText('Second reply')).toBeNull();
  });

  it('preserves the draft after a failed reply and lets the user retry', async () => {
    const user = userEvent.setup();
    sendMessage.mockRejectedValueOnce(new Error('Assistant unavailable.'));
    render(<App />);
    await user.type(screen.getByRole('textbox'), 'שלום גל{Enter}');
    await screen.findByRole('alert');
    expect(screen.getByRole('textbox').value).toBe('שלום גל');
    sendMessage.mockResolvedValueOnce(
      savedTurn('conversation-1', 'שלום גל', 'שלום!'),
    );
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await screen.findByText('שלום!');
    expect(createConversation).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('blocks duplicate sends while a reply is pending', async () => {
    const user = userEvent.setup();
    let finishReply;
    sendMessage.mockImplementation(
      () =>
        new Promise((resolve) => {
          finishReply = resolve;
        }),
    );
    render(<App />);
    await user.type(screen.getByRole('textbox'), 'Hello{Enter}');
    await waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('button', { name: 'Send message' }).disabled).toBe(
      true,
    );
    expect(
      screen.getByRole('button', { name: /New conversation/ }).disabled,
    ).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    expect(sendMessage).toHaveBeenCalledTimes(1);
    finishReply(savedTurn('conversation-1', 'Hello', 'Hello back.'));
    await screen.findByText('Hello back.');
  });

  it('navigates Home/About without losing the draft', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByRole('textbox'), 'Keep this draft');
    await user.click(screen.getByRole('link', { name: 'About', exact: true }));
    await screen.findByRole('heading', { name: 'Gal Sapir' });
    expect(screen.getByText(/Python FastAPI backend/)).toBeTruthy();
    await user.click(screen.getByRole('link', { name: 'Home', exact: true }));
    await screen.findByRole('textbox');
    expect(screen.getByRole('textbox').value).toBe('Keep this draft');
  });
});
