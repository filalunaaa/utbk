# NARO chat and user-controlled memory

## What the feature does

- Chat messages render as separate user and assistant bubbles.
- Conversations are saved to the signed-in user's Supabase account and can be reopened from the history list.
- Starting a new chat creates a new thread; moving to another practice question does not erase the current thread.
- NARO receives the last eight messages from the open conversation as context.
- Users may add up to 20 short memory notes. Only notes explicitly written in the Memori NARO panel are passed to the AI as cross-conversation context.
- Users can delete individual memory notes and delete entire conversations. Deleting a conversation cascades to its messages.
- NARO tutor is available to all signed-in users during regular practice. Conversation and memory rows remain isolated by `auth.uid()`; admin-only controls are separate.

## Tables

### `naro_conversations`
Stores conversation owner, short title and last activity time.

### `naro_messages`
Stores each user or assistant message, linked to both conversation and owner. A composite foreign key prevents messages from being attached to another user's conversation.

### `naro_memories`
Stores user-authored learning notes (maximum 400 characters each), classified as a learning preference, goal, topic, or other note.

## Security

All three tables have RLS enabled. Policies use `auth.uid()` so a user can access only rows with their own user ID. The browser uses the normal Supabase authenticated session and publishable key; no service-role secret is used in the frontend. The `anon` role receives no table privileges.

The Data API grants are explicit because newly created public tables are not automatically exposed by default in current Supabase projects. Grants and RLS are separate controls: grants make the table reachable; RLS restricts which rows the authenticated user can see. See the [Supabase changelog](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically) and [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

## AI context policy

- The currently opened conversation contributes the latest eight messages to the NARO prompt.
- Only notes explicitly added by the user in the memory panel are passed across conversations.
- The AI does not silently extract or store personal facts from chat messages as persistent memory.
- Memory notes are user-controlled and can be removed at any time.
- Chat history and memory data are stored in the user's Supabase account. Users should avoid putting passwords, login codes, health details, or other sensitive personal data in either area.

## Current limitations

- History UI shows the latest 30 conversations.
- Each opened conversation loads up to 80 messages.
- The current practice question is included as context for each new message; prior questions remain represented by the saved conversation text.
- Assistant messages that cannot be written to Supabase are still shown in the current browser session, but an error notice tells the user that the reply was not saved.
