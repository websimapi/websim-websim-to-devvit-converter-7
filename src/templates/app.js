export const getMainTsx = (title, webviewPath) => `/** @jsx Devvit.createElement */
/** @jsxFrag Devvit.Fragment */

import { Devvit, useState, useChannel } from '@devvit/public-api';

Devvit.configure({
  redditAPI: true,
  redis: true,
  realtime: true, // Enable Realtime
});

Devvit.addCustomPostType({
  name: 'WebSim Game',
  height: 'tall',
  render: (context) => {
    const [key, setKey] = useState(0);
    
    // Realtime Channel Bridge
    const channel = useChannel({
      name: 'websim_global',
      onMessage: (msg) => {
        // Forward realtime events to WebView
        context.ui.webView.postMessage('gameview', {
          type: 'WEBSIM_SOCKET_EVT',
          payload: msg
        });
      },
    });

    // Subscribe on mount
    channel.subscribe();

    return (
      <vstack height="100%" width="100%" alignment="center middle">
        <webview
          id="gameview"
          url="${webviewPath}"
          width="100%"
          height="100%"
          onMessage={(msg) => {
            // 1. Handle Realtime Sends from WebView
            if (msg.type === 'WEBSIM_SOCKET_MSG') {
               channel.send(msg.payload);
            }
            
            // 2. Handle Database Requests (Redis Bridge)
            if (msg.type === 'WEBSIM_DB_REQ') {
               const { id, action, collection, data, recordId } = msg.payload || {};
               const dbKey = \`websim:col:\${collection}\`;
               
               (async () => {
                   try {
                       let result;
                       if (action === 'getList') {
                           const all = await context.redis.hGetAll(dbKey);
                           // Parse items and filter out any nulls/errors
                           result = all ? Object.values(all).reduce((acc, val) => {
                               try { 
                                   const parsed = typeof val === 'string' ? JSON.parse(val) : val; 
                                   if(parsed) acc.push(parsed);
                               } catch(e) {}
                               return acc;
                           }, []) : [];
                           
                           // Sort by created_at desc
                           result.sort((a, b) => {
                               const dateA = a.created_at ? new Date(a.created_at) : new Date(0);
                               const dateB = b.created_at ? new Date(b.created_at) : new Date(0);
                               return dateB - dateA;
                           });
                       } 
                       else if (action === 'create') {
                           const newId = Math.random().toString(36).substr(2, 9);
                           const now = new Date().toISOString();
                           const user = await context.reddit.getCurrentUser();
                           const record = { 
                             ...data, 
                             id: newId, 
                             created_at: now, 
                             updated_at: now,
                             created_by: { 
                               id: context.userId || 'anon', 
                               username: user ? user.username : 'Player' 
                             }
                           };
                           await context.redis.hSet(dbKey, { [newId]: JSON.stringify(record) });
                           result = record;
                       }
                       else if (action === 'update') {
                           const existingStr = await context.redis.hGet(dbKey, recordId);
                           if (existingStr) {
                               const existing = typeof existingStr === 'string' ? JSON.parse(existingStr) : existingStr;
                               const updated = { ...existing, ...data, updated_at: new Date().toISOString() };
                               await context.redis.hSet(dbKey, { [recordId]: JSON.stringify(updated) });
                               result = updated;
                           } else {
                               throw new Error('Record not found: ' + recordId);
                           }
                       }
                       else if (action === 'delete') {
                           await context.redis.hDel(dbKey, [recordId]);
                           result = true;
                       }
                       else if (action === 'kvSet') {
                           const kvKey = 'websim:kv';
                           await context.redis.hSet(kvKey, { [data.key]: JSON.stringify(data.value) });
                           result = true;
                       }
                       else if (action === 'kvGet') {
                           const kvKey = 'websim:kv';
                           const val = await context.redis.hGet(kvKey, data.key);
                           try {
                               result = val ? JSON.parse(val) : null;
                           } catch(e) {
                               result = null; 
                           }
                       }
    
                       context.ui.webView.postMessage('gameview', {
                           type: 'WEBSIM_DB_RES',
                           payload: { id, success: true, data: result }
                       });
                   } catch (e) {
                       console.error('Redis DB Error:', e);
                       context.ui.webView.postMessage('gameview', {
                           type: 'WEBSIM_DB_RES',
                           payload: { id, success: false, error: String(e) }
                       });
                   }
               })();
            }

            // 3. Handle Console Logs
            if (msg.type === 'console' && msg.args) {
              const prefix = '[Web]';
              const args = [prefix, ...(msg.args || [])];
              if (msg.level === 'error') console.error(...args);
              else if (msg.level === 'warn') console.warn(...args);
              else if (msg.level === 'info') console.log(...args);
              else console.log(...args);
            }
          }}
        />
        <vstack padding="medium" gap="medium">
            <button icon="refresh" onPress={() => setKey(k => k + 1)}>Reload Game</button>
            <text size="small" color="neutral-content-weak">Logs are piped to terminal</text>
        </vstack>
      </vstack>
    );
  },
});

Devvit.addMenuItem({
  label: 'Create ${title.replace(/'/g, "\\'")}',
  location: 'subreddit',
  onPress: async (_event, context) => {
    const { reddit, ui } = context;
    try {
      const subreddit = await reddit.getCurrentSubreddit();
      const post = await reddit.submitPost({
        title: '${title.replace(/'/g, "\\'")}',
        subredditName: subreddit.name,
        preview: (
          <vstack height="100%" width="100%" alignment="center middle">
            <text size="large">Loading Game...</text>
          </vstack>
        ),
      });
      ui.showToast('Game created!');
      ui.navigateTo(post);
    } catch (error) {
      console.error('Error creating post:', error);
      ui.showToast('Failed to create game post');
    }
  },
});

export default Devvit;
`;

