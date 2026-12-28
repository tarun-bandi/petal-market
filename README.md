# Petal Market

Draft flowers, fill nursery rows and grow a garden on your phone. A shared screen shows the market, everyone's boards and the scoring replay. Play with 2–4 people, switch on **Party variant** for 5–6, or practice against bots.

[Play online](https://petal-market.tabandi2004.chatgpt.site/) · [Practice with bots](https://petal-market.tabandi2004.chatgpt.site/#practice) · [Rules and scoring](PLAYING.md#garden-rules)

## Run locally

Use Node.js 24 or newer. The repository includes the fonts, illustrations and QR renderer. No package installation, accounts or API keys are required.

```sh
node --run dev
```

For a solo game, open [localhost:4173](http://localhost:4173/) and choose **Test game**. On macOS, you can also run `./Start.command` to build the game and open a browser.

### Play across devices

1. Connect the host computer and phones to the same trusted Wi-Fi network.
2. Open the Wi-Fi address printed in the terminal on the shared screen. Choose **Host a game**. The QR code uses that address, so opening the host page at `localhost` will only work on the host computer.
3. Scan the QR code from each phone or open the same address and choose **Join a game**. Each seat needs its own device or browser profile.
4. Tap a name to choose the first player, then **Start game**. Leave the server running until everyone has finished. Press Ctrl+C to stop it.

The local server uses HTTP and listens on all IPv4 interfaces by default. Set `PETAL_HOST=127.0.0.1` for this computer only. Set `PORT` to change the default port of 4173.

Room codes expire 24 hours after creation. Anyone with a code can view the room, including nicknames and custom logos. Expired records are removed when a new room is created. The local database defaults to `rooms.sqlite`. Set `DATABASE=:memory:` for a temporary game or set `DATABASE` to a different file path. Practice runs entirely in the browser.

## Development

```sh
node --run build
node --run test
```

The test command rebuilds first and runs the rules and simulated browser tests with an in-memory database. To verify a full match and recalculate each player's score for every supported player count, run the following after building in a POSIX shell.

```sh
for n in 2 3 4 5 6; do
  TEST_FULL=yes TEST_PLAYERS="$n" node clients.mjs || exit 1
done
```

| Files | Purpose |
| --- | --- |
| `garden.mjs`, `engine.mjs` | Shared rules, turn validation, scoring and player views |
| `index.html`, `style.css`, `game.js` | Lobby, shared screen and phone controls |
| `practice.js`, `scoring.js`, `stopwatch.js` | Bots, replays and turn timing |
| `artwork.js`, `logos.js`, `art/` | Tile designs, custom logos, illustrations and fonts |
| `server.mjs`, `local.mjs`, `database.mjs` | Room API, local HTTP server and SQLite adapter |
| `test.mjs`, `clients.mjs` | Engine tests and simulated multiplayer matches |

Edit the source files and restart `node --run dev` to rebuild. The build creates `page.mjs` for local use and `dist/server/index.js` for the Worker. Both are generated files. To self-host the Worker, apply [the room schema](drizzle/0000_rooms.sql) to a D1 database, bind it as `DB` and deploy the built module at the root of your domain.

## License

The original game code, documentation and illustrations use the [MIT License](LICENSE). Third-party files retain their own licenses.

- [uqr 0.1.2](vendor/uqr.LICENSE) uses the MIT License.
- [Caprasimo](vendor/caprasimo.LICENSE) and [Nunito](vendor/nunito.LICENSE) use the SIL Open Font License 1.1.
