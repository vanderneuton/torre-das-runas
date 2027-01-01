using System.IO;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.UIElements;

namespace TorreDasRunas.Editor
{
    /// <summary>Deixa o projeto pronto na primeira vez que ele abre e cria o menu "Torre das Runas".</summary>
    [InitializeOnLoad]
    public static class Preparar
    {
        const string CenaVazia = "Assets/Jogo.unity", Tela = "Assets/Resources/Tela.asset";
        static Preparar() { EditorApplication.delayCall += Tudo; }
        static void Tudo()
        {
            if (EditorApplication.isPlayingOrWillChangePlaymode) return; if (EditorApplication.isCompiling || EditorApplication.isUpdating) { EditorApplication.delayCall += Tudo; return; }
            PlayerSettings.productName = "Torre das Runas"; PlayerSettings.companyName = "Torre das Runas"; PlayerSettings.runInBackground = true; PlayerSettings.resizableWindow = true; PlayerSettings.fullScreenMode = FullScreenMode.Windowed; PlayerSettings.defaultScreenWidth = 1600; PlayerSettings.defaultScreenHeight = 900; PlayerSettings.allowFullscreenSwitch = true; if (PlayerSettings.colorSpace != ColorSpace.Gamma) PlayerSettings.colorSpace = ColorSpace.Gamma; // as cores do jogo foram pensadas nesse modo
            // toque e mouse: o jogo usa a entrada clássica (0) ou as duas juntas (2)
            var ajustes = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/ProjectSettings.asset"); if (ajustes.Length > 0) { var so = new SerializedObject(ajustes[0]); var ent = so.FindProperty("activeInputHandler"); if (ent != null && ent.intValue == 1) { ent.intValue = 2; so.ApplyModifiedPropertiesWithoutUndo(); Debug.LogWarning("Torre das Runas: feche e abra o Unity uma vez para o toque funcionar."); } }
            if (!File.Exists(Tela)) { var p = ScriptableObject.CreateInstance<PanelSettings>(); p.themeStyleSheet = AssetDatabase.LoadAssetAtPath<ThemeStyleSheet>("Assets/Resources/Tema.tss"); AssetDatabase.CreateAsset(p, Tela); }
            if (!File.Exists(CenaVazia)) { var s = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single); EditorSceneManager.SaveScene(s, CenaVazia); }
            if (EditorBuildSettings.scenes.Length == 0) EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(CenaVazia, true) }; AssetDatabase.SaveAssets();
        }
        [MenuItem("Torre das Runas/Jogar")] static void Jogar() { if (!EditorApplication.isPlaying) { EditorSceneManager.OpenScene(CenaVazia); EditorApplication.isPlaying = true; } }
        static bool _abre; [MenuItem("Torre das Runas/Criar para Windows sem abrir")] static void WindowsSemAbrir() { _abre = false; Criar(BuildTarget.StandaloneWindows64, "TorreDasRunas.exe"); }
        [MenuItem("Torre das Runas/Criar o jogo para Windows")] static void Windows() { _abre = true; Criar(BuildTarget.StandaloneWindows64, "TorreDasRunas.exe"); }
        static void Criar(BuildTarget alvo, string nome)
        {
            Tudo(); string pasta = Path.Combine(Directory.GetParent(Application.dataPath).FullName, "Pronto"); Directory.CreateDirectory(pasta); string exe = Path.Combine(pasta, nome); var r = BuildPipeline.BuildPlayer(new[] { CenaVazia }, exe, alvo, BuildOptions.None);
            if (r.summary.result == UnityEditor.Build.Reporting.BuildResult.Succeeded) { if (_abre && !Application.isBatchMode) System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = pasta }); } else if (Application.isBatchMode) EditorApplication.Exit(1); else EditorUtility.DisplayDialog("Torre das Runas", "Não consegui criar o jogo. Veja o motivo na janela Console.", "OK");
        }
    }

    /// <summary>Desenhos sem compressão, para o jogo ficar nítido.</summary>
    public class Desenhos : AssetPostprocessor
    {
        public override uint GetVersion() { return 2; }
        void OnPreprocessTexture()
        {
            var t = (TextureImporter)assetImporter; if (!assetPath.StartsWith("Assets/Resources/")) return; bool icone = assetPath.Contains("/Icones/");
            t.textureCompression = TextureImporterCompression.Uncompressed; t.npotScale = TextureImporterNPOTScale.None; t.alphaIsTransparency = true; t.mipmapEnabled = true; t.filterMode = FilterMode.Trilinear; t.anisoLevel = icone ? 1 : 8; t.wrapMode = icone ? TextureWrapMode.Clamp : TextureWrapMode.Repeat; t.maxTextureSize = 4096; if (assetPath.Contains("/Mapa/")) { t.alphaIsTransparency = false; t.wrapMode = TextureWrapMode.Clamp; }
        }
    }
}
