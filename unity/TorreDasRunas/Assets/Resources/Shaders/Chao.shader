// Gramado do castelo (com as trilhas de terra) e campos do vale
Shader "Torre/Chao"
{
    Properties { _Cor ("Cor", Color) = (1,1,1,1) _Campo ("Campo", Float) = 0 _OF ("Camada", Float) = 0 _OU ("Camada fina", Float) = 0 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Offset [_OF], [_OU]
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float4 _Cor, _Trilhas; float _Campo; // _Trilhas: jardim, poço e lago abertos (0 ou 1)
            struct entra { float4 vertex : POSITION; float3 normal : NORMAL; float4 color : COLOR; };
            struct passa { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 w : TEXCOORD1; float fundo : TEXCOORD2; float4 cor : COLOR; };
            passa vert(entra v)
            {
                passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0)); o.fundo = -mul(UNITY_MATRIX_V, float4(w, 1.0)).z;
                o.n = UnityObjectToWorldNormal(v.normal); o.w = w; o.cor = v.color * _Cor; return o;
            }
            float Trilha(float2 p, float2 a, float2 b) { float2 q = p - a, d = b - a; return length(q - d * saturate(dot(q, d) / dot(d, d))); }
            float Mancha(float2 p) { return sin(p.x * 0.11 + sin(p.y * 0.07) * 2.0) * sin(p.y * 0.13 + sin(p.x * 0.05) * 2.4); }
            float3 Gramado(float3 c, float2 p)
            {
                float r = length(p), n = Mancha(p * 2.7 + 13.0); c *= 1.0 + 0.045 * smoothstep(0.08, 0.12, n);
                float w = sin(p.x * 0.8 + p.y * 0.3) * 0.22 + sin(p.y * 1.1 - p.x * 0.4) * 0.18;
                float d = min(Trilha(p, float2(-8.89, -8.78), float2(-17.79, -17.57)) + 99.0 * (1.0 - _Trilhas.z), Trilha(p, float2(-9.79, 7.77), float2(-21.31, 16.91)) + 99.0 * (1.0 - _Trilhas.y));
                d = min(d, min(Trilha(p, float2(9.79, 7.77), float2(18.41, 14.61)) + 99.0 * (1.0 - _Trilhas.x), Trilha(p, float2(0.0, 12.5), float2(0.0, 79.0)))) + w;
                float q = max(fwidth(d), 0.01), m = 1.0 - smoothstep(1.1 - q, 1.1 + q, d), e = 1.0 - smoothstep(1.4 - q, 1.4 + q, d) - m;
                float3 terra = float3(0.46, 0.33, 0.2) * (0.96 + 0.08 * step(0.1, n));
                c = lerp(c, c * 0.62, e); c = lerp(c, terra, m * 0.92 * smoothstep(5.5, 7.5, r)); return lerp(c, float3(0.8, 0.86, 0.96) * (0.82 + 0.3 * (c.r + c.g + c.b)), _Neve * 0.85);
            }
            float Borda(float v, float l) { float w = max(fwidth(v), 0.004); return smoothstep(l - w, l + w, v); }
            float3 Campo(float3 c, float2 p)
            {
                float px = length(fwidth(p)), n = RuidoN(p * 0.035) * 0.62 + RuidoN(p * 0.1 + 7.0) * 0.28 + RuidoN(p * 0.31) * 0.1, m = RuidoN(p * 0.022 + 40.0) * 0.7 + RuidoN(p * 0.12 + 9.0) * 0.3;
                c = lerp(c, c * float3(0.8, 0.88, 0.94), 1.0 - Borda(n, 0.4)); c = lerp(c, c * float3(1.13, 1.12, 1.0), Borda(n, 0.56)); c = lerp(c, c * float3(1.1, 1.06, 0.97), Borda(n, 0.7));
                c = lerp(c, c * float3(1.26, 1.03, 0.85), Borda(m, 0.7) * 0.6);
                float perto = 1.0 - smoothstep(0.1, 0.24, px);
                float2 q = p * 0.42, g = floor(q), f = frac(q) - 0.5; float h = RuidoH(g + 3.0); f += (float2(h, RuidoH(g + 11.0)) - 0.5) * 0.5;
                float tufo = step(0.55, h) * (1.0 - smoothstep(0.0, 0.05, abs(f.x) * 1.1 + abs(f.y + abs(f.x) * 1.6) - 0.1)); c = lerp(c, c * float3(1.22, 1.2, 1.0), tufo * perto);
                q = p * 0.8; g = floor(q); f = frac(q) - 0.5; h = RuidoH(g + 71.0); float zona = Borda(RuidoN(p * 0.06 + 90.0), 0.6);
                float flor = step(0.8, h) * zona * (1.0 - smoothstep(0.12, 0.17, length(f)));
                float3 k = h < 0.88 ? float3(1.0, 0.82, 0.22) : (h < 0.94 ? float3(1.0, 0.93, 0.96) : float3(0.95, 0.42, 0.62)); return lerp(c, k, flor * perto);
            }
            float4 frag(passa i) : SV_Target
            {
                float2 p = float2(i.w.x, -i.w.z); // o desenho do chão usa o eixo do jogo original
                float3 a = Gramado(i.cor.rgb, p) * (1.0 - 0.3 * _Luta), b = Campo(i.cor.rgb, p), c = _Campo > 0.5 ? lerp(b, float3(0.62, 0.7, 0.82) + b * 0.35, _Neve * 0.9) : a;
                return float4(Bruma(c * Luz(normalize(i.n), i.w), i.fundo, i.w.y, 1.0), 1.0);
            }
            ENDCG
        }
    }
}
