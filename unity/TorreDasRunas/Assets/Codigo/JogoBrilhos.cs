using UnityEngine;

namespace TorreDasRunas
{
    /// <summary>Acabamento da imagem, na câmera: brilho em volta das luzes, raios de sol e cores mais vivas. Os botões e as letras ficam por cima, sem efeito.</summary>
    public class Brilhos : MonoBehaviour
    {
        public Mundo M; public static bool Ligado = true; Material _m; static readonly int Brilho = Shader.PropertyToID("_Brilho"), Passo = Shader.PropertyToID("_Passo"), Dir = Shader.PropertyToID("_Dir"), Raios = Shader.PropertyToID("_Raios");
        void OnEnable() { var s = Resources.Load<Shader>("Shaders/Final"); if (s != null && s.isSupported) _m = new Material(s); }
        void OnRenderImage(RenderTexture de, RenderTexture para)
        {
            if (_m == null || M == null || !Ligado) { Graphics.Blit(de, para); return; }
            int w = Mathf.Max(8, de.width / 2), h = Mathf.Max(8, de.height / 2); var a = RenderTexture.GetTemporary(w, h, 0, RenderTextureFormat.ARGB32); a.filterMode = FilterMode.Bilinear; _m.SetFloat(Passo, 0); Graphics.Blit(de, a, _m);
            var b = RenderTexture.GetTemporary(w / 2, h / 2, 0, RenderTextureFormat.ARGB32); b.filterMode = FilterMode.Bilinear; Graphics.Blit(a, b); RenderTexture.ReleaseTemporary(a); _m.SetFloat(Passo, 1);
            for (int i = 0; i < 3; i++)
            {
                float k = 1 + i * 1.4f; var c = RenderTexture.GetTemporary(w / 2, h / 2, 0, RenderTextureFormat.ARGB32); c.filterMode = FilterMode.Bilinear; _m.SetVector(Dir, new Vector4(2 * k / w, 0, 0, 0)); Graphics.Blit(b, c, _m); _m.SetVector(Dir, new Vector4(0, 2 * k / h, 0, 0)); Graphics.Blit(c, b, _m); RenderTexture.ReleaseTemporary(c);
            }
            _m.SetFloat(Passo, 2); _m.SetTexture(Brilho, b); _m.SetVector(Raios, new Vector4(0.86f, 1.12f, M.RaiosDeSol, (float)de.width / de.height)); Graphics.Blit(de, para, _m); RenderTexture.ReleaseTemporary(b);
        }
    }
}
