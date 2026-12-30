# Playing on your phone

1. Extract the ZIP. Upload its contents to a GitHub repository with package.json and build.cjs at the top level.
2. Connect that repository to a Render Web Service using Node, build command `npm ci && npm run build` and start command npm start. Deploy at the root of its HTTPS address.
3. Open that address on the phone. Add the game to the home screen from Android Chrome or iPhone Safari. Open the new icon while connected and wait for Offline ready. Check it once in airplane mode.
4. Without internet, choose Player vs AI or Local 1v1. Online 1v1 needs the server and a connection. Both players open the same address and enter the same 4–10 character room code using letters and numbers. The first waits for the second.
5. If the phone clears the game data, reconnect and reopen the app to cache it again. After each game update, rebuild index.html before deploying. The build updates the offline cache version automatically.
