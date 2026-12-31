# Scene Keeper

A standalone Lumiverse extension: a small continuity notebook for every chat and branch. It uses your current theme's colours and fonts, with compact mobile layouts and no floating overlays.

## 1.1.0 — archive interface

A new archive-inspired presentation takes visual cues from [LumiBooks](https://github.com/AMousePad/LumiBooks): compact icon tabs, a book seal, fine corner details, Roman-numbered notebook sections, and subtle geometric backgrounds. The styling is implemented independently, with no LumiBooks source code, artwork, bundled fonts, or runtime dependency. Colours follow the active Lumiverse theme.

- **Notebook** contains your scene cards and editor.
- **History** lets you expand and read every saved notebook version in the panel.
- **Settings** holds the recap connection and reasoning option.

Arrow keys, Home, and End navigate the tabs. Unsaved edits are retained while changing tabs. The existing message-linked journal, branch cutoff, saved preferences, and toolbar bookmark are preserved.

## Install

In Lumiverse, open **Extensions → Install from Source** and enter:

```
https://github.com/clovergirl99/-lumiverse-scene-keeper
```

Allow Chats, Chat mutation, Personas, Generation, and UI panels. Lumiverse requires the permission named **Chat mutation** even for reading saved messages through `chat.getMessages`. Scene Keeper uses that API to read the transcript; it does not edit or delete your chat messages. When updating from 1.0.0, approve this newly requested permission. The compiled frontend and backend are included, so installation works from the Android app as well as desktop. Use a current Lumiverse release with the Spindle UUID and account storage APIs.

Open **Scenes** in the extension tabs, or use the bookmark action in the chat input toolbar.

### 1.0.1 fixes

- Declare the host-required `chat_mutation` permission so notebooks can read messages and finish loading.
- Mount a bookmark directly in the native chat action toolbar. Keep the input-action menu entry as another way to open Scene Keeper.
- Show an actionable permission message instead of leaving a failed notebook labelled as loading.

## Your notebook

- **Where we left off** — a short editable recap.
- **The scene** — location, time, cast, and current situation.
- **Relationships & secrets** — where they stand and who knows what.
- **Loose threads** — promises, unresolved arguments, and other unfinished events.
- **Plans · hasn’t happened** — personal ideas, explicitly separate from established continuity.
- **Persona & add-ons** — a reference for the persona, avatar, outfit, and enabled add-ons in that scene.

Use the pencil to edit, then **Save notebook**. Choose **Notebook through** to view or save notes for an earlier point. Normally leave it on the latest message. Editing earlier entries is explicit: only write things established by that point.

**Capture current setup** fills in the current persona ID, base image ID, and enabled local add-on names/global add-on IDs. This is an editable reference, not a restore command. It does not change your persona, add-ons, or avatar. Capture is available only at the latest message; record historical setups yourself. Alternate avatar selection can be described in the same field.

## Branch behaviour

Every save is an immutable checkpoint anchored to a message and its preceding active history. Native branches receive a frozen copy of matching checkpoints at or before their fork point. They do not read the parent's latest notebook dynamically.

For example:

1. A note saved for message 1 says they meet at a lake.
2. Another saved for message 20 says they reconciled after an argument.
3. A branch from message 1 gets the lake entry, never the later reconciliation.
4. If no note had been saved that early, the branch starts blank. You can generate a small recap using only its opening messages.

Changing the parent's notebook after branching cannot alter a branch's frozen notebook. Editing a child notebook cannot change its parent or siblings. Plans and persona references follow the same cutoff as the rest of their saved checkpoint.

For pre-existing branches, or branches made while Scene Keeper was disabled, only verifiable checkpoints saved before the branch's creation are eligible. Ambiguous same-second saves are excluded. If the parent or exact fork point is unavailable, it starts blank rather than guessing. Imported or manually reparented chats without native branch metadata are not reconstructed by name.

Swiping, editing, hiding, or deleting an earlier message can invalidate later checkpoints. Those versions remain readable in **Notebook history**, but are not treated as current continuity or inherited into another branch. Switching back to the original text can make its matching checkpoints available again.

## Optional recap generation

Click **Generate recap** to read the visible, active messages through the chosen endpoint. It sends those messages and matching established notebook fields to your selected Lumiverse model connection. It does not include future messages, other branches, alternate swipes, hidden messages, future plans, or character-card instructions. It generates a reviewable draft of the first four fields; your plans and setup remain yours.

Edit the draft and save it only when satisfied. Generation never runs automatically, sends a chat reply, or inserts notebook content into your normal prompts. Treat model summaries as suggestions to check.

The **Settings** tab lets you choose a connection. Reasoning settings normally inherit from that connection. The optional **Always use thinking_token_budget: 1** toggle overrides the reasoning source for that request, matching Shared Tag Picker's option. Both preferences are saved through Lumiverse's account settings.

Chats over 300,000 transcript characters are rejected explicitly rather than silently truncated. Individual providers may have smaller context limits.

## Storage and updates

Notebooks live in account-scoped extension storage under the stable identifier `lumiverse_scene_keeper`, separate from inherited chat metadata. Updates preserve saved notebooks; devices connected to the same Lumiverse server/account share them. Separate Lumiverse installations do not automatically share storage.

Saves check the notebook revision and message history. If another device saves first, your stale draft is not allowed to overwrite it silently. Unsaved edits are kept while switching chats within the current page; save before reloading the app or updating the extension. Saved versions remain available in notebook history. Uninstall/data-reset behaviour is controlled by Lumiverse, so keep normal server backups.

No changes to Branch Library, Shared Tag Picker, Persona Add-on Organizer, or your themes are required. This first release has its own drawer and bookmark action; it does not add summaries to another extension's cards.

## Development

```sh
bun install --frozen-lockfile
bun run typecheck
bun test
bun run build
bun run test:browser
```

Browser tests launch a clean headless Chrome against a local fixture with both compiled entry points. Set `CHROME_PATH` when Chrome is installed elsewhere. Set `THEME_CSS` to an optional local theme stylesheet for compatibility checks. They do not connect to your running Lumiverse instance or use a real model connection.

MIT licensed.
