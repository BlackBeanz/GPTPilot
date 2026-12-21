using System.IO;
using UnityEngine;

namespace GPTPilot
{
    public static class Settings
    {
        public static string apiKey => System.Environment.GetEnvironmentVariable("OPENAI_API_KEY") ?? "";
        public static string model = "gpt-5.4-mini";
        public static bool allowActions = false;
        public static bool Allowed(string name) => allowActions || safe.Contains(name);
        private static readonly System.Collections.Generic.HashSet<string> safe =
            new System.Collections.Generic.HashSet<string> { "get_vessel_telemetry", "get_orbit_info", "get_delta_v", "get_resources", "get_available_bodies", "get_delta_v_map", "get_full_delta_v_map", "get_mission_plan", "get_next_mission_step", "get_current_scene", "get_landing_locations", "get_maneuver_node_info", "get_available_parts", "get_part_categories", "get_game_economy", "get_science_experiments", "get_tech_tree", "get_contracts", "get_crew_info" };
        public static string keybind = "LeftAlt+C";
        public static float windowPosX = 100f;
        public static float windowPosY = 100f;
        public static float windowWidth = 450f;
        public static float windowHeight = 600f;
        public static int maxHistoryMessages = 200;
        public static bool enableTelemetryHUD = true;
        public static bool enableMcpServer = false;
        public static int mcpPort = 8745;

        private static string configPath = Path.Combine(KSPUtil.ApplicationRootPath, "GameData/GPTPilot/config.cfg");
        public static string ModelDisplayName => model + (allowActions ? " [control]" : " [read only]");

        public static void Load()
        {
            allowActions = false;
            if (!File.Exists(configPath))
            {
                Debug.Log("[GPTPilot] Config file not found, using defaults.");
                return;
            }

            ConfigNode root = ConfigNode.Load(configPath);
            if (root == null) return;

            ConfigNode cfg = root.HasNode("GPTPILOT_CONFIG")
                ? root.GetNode("GPTPILOT_CONFIG")
                : root;

            if (cfg.HasValue("model")) model = cfg.GetValue("model");
            if (cfg.HasValue("keybind")) keybind = cfg.GetValue("keybind");
            if (cfg.HasValue("windowPosX")) float.TryParse(cfg.GetValue("windowPosX"), out windowPosX);
            if (cfg.HasValue("windowPosY")) float.TryParse(cfg.GetValue("windowPosY"), out windowPosY);
            if (cfg.HasValue("windowWidth")) float.TryParse(cfg.GetValue("windowWidth"), out windowWidth);
            if (cfg.HasValue("windowHeight")) float.TryParse(cfg.GetValue("windowHeight"), out windowHeight);
            if (cfg.HasValue("maxHistoryMessages")) int.TryParse(cfg.GetValue("maxHistoryMessages"), out maxHistoryMessages);
            if (cfg.HasValue("enableTelemetryHUD")) bool.TryParse(cfg.GetValue("enableTelemetryHUD"), out enableTelemetryHUD);
            if (cfg.HasValue("enableMcpServer")) bool.TryParse(cfg.GetValue("enableMcpServer"), out enableMcpServer);
            if (cfg.HasValue("mcpPort")) int.TryParse(cfg.GetValue("mcpPort"), out mcpPort);
            Debug.Log("[GPTPilot] Settings loaded.");
        }

        public static void Save()
        {
            ConfigNode root = new ConfigNode();
            ConfigNode cfg = root.AddNode("GPTPILOT_CONFIG");

            cfg.AddValue("model", model);
            cfg.AddValue("keybind", keybind);
            cfg.AddValue("windowPosX", windowPosX);
            cfg.AddValue("windowPosY", windowPosY);
            cfg.AddValue("windowWidth", windowWidth);
            cfg.AddValue("windowHeight", windowHeight);
            cfg.AddValue("maxHistoryMessages", maxHistoryMessages);
            cfg.AddValue("enableTelemetryHUD", enableTelemetryHUD);
            cfg.AddValue("enableMcpServer", enableMcpServer);
            cfg.AddValue("mcpPort", mcpPort);

            root.Save(configPath);
            Debug.Log("[GPTPilot] Settings saved.");
        }

        public static void DrawSettingsPanel()
        {
            GUILayout.Label("--- Settings ---", GUILayout.ExpandWidth(true));

            GUILayout.Label(string.IsNullOrEmpty(apiKey) ? "OPENAI_API_KEY absent (MCP still works)" : "OpenAI key loaded from environment");
            GUILayout.Label("OpenAI model");
            model = GUILayout.TextField(model);
            allowActions = GUILayout.Toggle(allowActions, "Allow game changes (chat and local MCP, this scene)");
            enableTelemetryHUD = GUILayout.Toggle(enableTelemetryHUD, "Show Telemetry HUD");

            GUILayout.BeginHorizontal();
            enableMcpServer = GUILayout.Toggle(enableMcpServer, "MCP Server:", GUILayout.Width(100));
            string mcpPortStr = GUILayout.TextField(mcpPort.ToString(), GUILayout.Width(50));
            int.TryParse(mcpPortStr, out mcpPort);
            GUILayout.Label(enableMcpServer ? "localhost:" + mcpPort : "off", GUILayout.ExpandWidth(true));
            GUILayout.EndHorizontal();

            if (GUILayout.Button("Save (restart for MCP)"))
                Save();
        }
    }
}

