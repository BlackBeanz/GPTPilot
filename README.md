# GPTPilot 0.1.0 • KSP 1.12.x
Experimental fork of [NodeNestor/ClaudePilot](https://github.com/NodeNestor/ClaudePilot), licensed MIT per the [upstream README](UPSTREAM.md). Original authors retain their credits. This branch provides source and a runnable Node.js bridge. No compiled mod is bundled.

## Connect with your ChatGPT account through local Codex
Use Node.js 20.15+ and Codex CLI signed in with ChatGPT. No OpenAI API key is needed for this route. Start in the extracted folder in PowerShell.

1. Use the GPTPilot build below, or try the [original release](https://github.com/NodeNestor/ClaudePilot/releases) with MCP Server enabled on 8745 and KSP restarted. Use only one mod. The original server permits browser origins and has no game-side read-only lock. Prefer the fork, especially when using a career save.
2. Open a sandbox flight, then run the following. The check should print your current scene.

~~~powershell
node .\bridge.mjs --check
codex mcp add gptpilot -- node "$PWD\bridge.mjs"
codex mcp list
codex
~~~

3. In a fresh local Codex session, ask “Use gptpilot to report the active vessel, orbit and remaining delta-v. Flag missing data and make no changes.” If disconnected, check the port, restart the game and repeat the check. Remove the registration with `codex mcp remove gptpilot`.

## Connect ChatGPT web
If your account offers custom MCP servers and Tunnel, use [OpenAI Secure MCP Tunnel](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) with a stdio command such as **node C:\GPTPilot\bridge.mjs** (adjust the absolute path). Keep the tunnel running. In [Plugins](https://chatgpt.com/plugins) add a custom MCP server, select Tunnel, choose that tunnel, review permissions and confirm discovery of 11 read tools. Enable it in a new chat. See [OpenAI setup](https://developers.openai.com/plugins/deploy/connect-chatgpt). Registration and account access are separate from installing the mod. Never port-forward 8745.

## Build the native in-game chat
Requires Windows, .NET SDK, .NET Framework 4.7.2 targeting pack and KSP 1.12.x. Close KSP. Move any existing ClaudePilot outside GameData. Replace the example path.

~~~powershell
.\Build.ps1 -KSPDir 'D:\SteamLibrary\steamapps\common\Kerbal Space Program' -Install
~~~

Omit -Install for build only. Existing config is preserved and previous DLL backed up. New installs enable loopback MCP. Disable in Cfg, save and restart if unused. Remove GameData\GPTPilot to uninstall.

For Alt+P in-game chat only, set OPENAI_API_KEY in the environment of the game process. API usage is billed separately. Start KSP directly from the same PowerShell window, changing the path below. The environment variable is visible to other loaded mods. Use only trusted mods. Never paste keys into chat, config or GitHub.

~~~powershell
$key = Read-Host 'OpenAI API key' -AsSecureString
$env:OPENAI_API_KEY = [Net.NetworkCredential]::new('', $key).Password
try { Start-Process 'D:\SteamLibrary\steamapps\common\Kerbal Space Program\KSP_x64.exe' }
finally { Remove-Item Env:OPENAI_API_KEY }
~~~

Open Alt+P, select Cfg to edit the model if necessary. Use a Chat Completions model with function calling. Requests include conversation and tool results. Up to 12 model rounds per turn. No automatic API calls for autopilot events.

## Control and testing
Read-only at scene start. Cfg → Allow game changes enables actions for in-game chat AND local processes on the unauthenticated MCP port until the next scene. Only enable on a trusted computer with a disposable save. To also enable 11 selected controls in the bridge, append --control after bridge.mjs in its registration command and restart the client. MechJeb2 is needed for autopilot. Stop interrupts chat, it does not reverse commands or disengage an active autopilot. Check flight state after any timeout before retrying.

With KSP closed, run **node test.mjs** from this folder. It binds loopback port 8745, checks all schemas and exercises simulated calls. It cannot verify the DLL, model access, tunnel registration or live physics. First test telemetry, then try creating a maneuver node in sandbox and inspect it manually before any burn.
