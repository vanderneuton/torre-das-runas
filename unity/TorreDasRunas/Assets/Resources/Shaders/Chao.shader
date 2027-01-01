// Gramado do castelo (com as trilhas de terra) e campos do vale
Shader "Torre/Chao"
{
    Properties { _MainTex ("Mapa", 2D) = "black" {} _Cor ("Cor", Color) = (1,1,1,1) _Campo ("Campo", Float) = 0 _OF ("Camada", Float) = 0 _OU ("Camada fina", Float) = 0 }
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
            sampler2D _MainTex;
            float4 _Cor, _Trilhas; float _Campo; // _MainTex: distância até ruas, lotes, estradas e água (feito por ferramentas/arte/mapa.py); _Trilhas.w: onde está a muralha
            struct entra { float4 vertex : POSITION; float3 normal : NORMAL; float4 color : COLOR; };
            struct passa { float4 pos : SV_POSITION; float3 n : TEXCOORD0; float3 w : TEXCOORD1; float fundo : TEXCOORD2; float2 uv : TEXCOORD3; float4 cor : COLOR; };
            passa vert(entra v)
            {
                passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0)); o.fundo = -mul(UNITY_MATRIX_V, float4(w, 1.0)).z;
                o.n = UnityObjectToWorldNormal(v.normal); o.w = w; o.uv = w.xz / (_Campo > 0.5 ? 2000.0 : 160.0) + 0.5; o.cor = v.color * _Cor; return o;
            }
            float Mancha(float2 p) { return sin(p.x * 0.11 + sin(p.y * 0.07) * 2.0) * sin(p.y * 0.13 + sin(p.x * 0.05) * 2.4); }
            float Corta(float d, float l) { float q = max(fwidth(d), 0.01); return 1.0 - smoothstep(l - q, l + q, d); } // 1 dentro, 0 fora
            // estrada reta que sai da torre neste ângulo (seno, cosseno)
            float Raio(float2 p, float s, float c, float meia, float de) { return max(abs(p.x * c - p.y * s) - meia, de - (p.x * s + p.y * c)); }
            float3 Terra(float2 p) { float n = RuidoN(p * 0.55), v = RuidoN(p * 0.16 + 20.0); return float3(0.56, 0.41, 0.25) * (1.0 - 0.1 * step(n, 0.36) + 0.08 * step(0.6, v)); }
            // pedrinhas de tamanhos diferentes, com a junta escura
            float3 Pedras(float2 p)
            {
                float2 q = p * 0.82, g = floor(q); float a = 9.0, b = 9.0, h = 0.0;
                for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { float2 o = float2(j, k), v = o + 0.5 + (float2(RuidoH(g + o + 5.0), RuidoH(g + o + 31.0)) - 0.5) * 0.72 - (q - g); float d = dot(v, v); if (d < a) { b = a; a = d; h = RuidoH(g + o + 77.0); } else if (d < b) b = d; }
                float f = sqrt(b) - sqrt(a), w = max(length(fwidth(q)), 0.01), some = saturate(w * 2.2 - 0.25);
                float3 c = lerp(float3(0.5, 0.49, 0.56), float3(0.66, 0.64, 0.66), h); c = lerp(c, float3(0.66, 0.57, 0.47), step(0.8, h)); c *= 1.0 + 0.12 * smoothstep(0.24, 0.3, f) * (1.0 - some);
                return lerp(lerp(float3(0.27, 0.26, 0.34), c, smoothstep(0.06, 0.06 + w * 1.2, f)), float3(0.55, 0.53, 0.56), some * 0.6);
            }
            float Borda(float v, float l) { float w = max(fwidth(v), 0.004); return smoothstep(l - w, l + w, v); }
            // manchas claras e escuras da grama: as mesmas dentro e fora do castelo
            float3 Tons(float3 c, float2 p)
            {
                float n = RuidoN(p * 0.035) * 0.62 + RuidoN(p * 0.1 + 7.0) * 0.28 + RuidoN(p * 0.31) * 0.1, u = RuidoN(p * 0.022 + 40.0) * 0.7 + RuidoN(p * 0.12 + 9.0) * 0.3;
                c = lerp(c, c * float3(0.8, 0.88, 0.94), 1.0 - Borda(n, 0.4)); c = lerp(c, c * float3(1.13, 1.12, 1.0), Borda(n, 0.56)); c = lerp(c, c * float3(1.1, 1.06, 0.97), Borda(n, 0.7));
                c = lerp(c, c * float3(1.26, 1.03, 0.85), Borda(u, 0.7) * 0.6);
                return c;
            }
            float3 Gramado(float3 c, float2 p, float2 m)
            {
                float r = length(p), muro = _Trilhas.w; c = Tons(c, p);
                float dentro = step(r, muro - 3.2), torto = sin(p.x * 0.8 + p.y * 0.3) * 0.28 + sin(p.y * 1.1 - p.x * 0.4) * 0.22;
                // do lado de fora: a rua que contorna a muralha e uma estrada para cada vila, reino e fortaleza
                float e = abs(r - muro - 11.0) - 2.2, de = muro + 11.0;
                e = min(e, min(Raio(p, 0.9757, 0.2190, 2.7, de), min(Raio(p, 0.3817, -0.9243, 2.7, de), Raio(p, -0.9435, 0.3313, 2.7, de)))); e = min(e, min(min(Raio(p, 0.6442, 0.7648, 2.5, de), Raio(p, 0.8874, -0.4611, 2.5, de)), min(Raio(p, -0.9658, -0.2594, 2.5, de), Raio(p, -0.5837, 0.8120, 2.5, de)))); e = min(e, Raio(p, -0.5467, -0.8374, 10.0, de)); // a última é a trilha do gigante
                e += torto; float porta = Raio(p, 0.0, 1.0, 3.6, 11.0); e = lerp(e, 99.0, dentro); float rua = lerp(porta, (0.5 - m.x) * 15.94, dentro), lote = lerp(99.0, (0.5 - m.y) * 15.94, dentro);
                float t = max(Corta(e, 0.0), Corta(lote, 0.0)), bt = max(Corta(e, 0.38), Corta(lote, 0.34)) - t; c = lerp(c, c * 0.55, saturate(bt)); if (t > 0.0) c = lerp(c, Terra(p), t);
                float q = Corta(rua, 0.0), bq = Corta(rua, 0.42) - q; c = lerp(c, float3(0.16, 0.15, 0.2), saturate(bq)); if (q > 0.0) c = lerp(c, Pedras(p) * lerp(0.84, 1.0, Corta(rua, -0.5)), q);
                return lerp(c, float3(0.8, 0.86, 0.96) * (0.82 + 0.3 * (c.r + c.g + c.b)), _Neve * (0.85 - 0.45 * max(q, t)));
            }
            float3 Campo(float3 c, float2 p, float3 m)
            {
                float px = length(fwidth(p)); c = Tons(c, p);
                float perto = 1.0 - smoothstep(0.1, 0.24, px);
                float2 q = p * 0.42, g = floor(q), f = frac(q) - 0.5; float h = RuidoH(g + 3.0); f += (float2(h, RuidoH(g + 11.0)) - 0.5) * 0.5;
                float tufo = step(0.55, h) * (1.0 - smoothstep(0.0, 0.05, abs(f.x) * 1.1 + abs(f.y + abs(f.x) * 1.6) - 0.1)); c = lerp(c, c * float3(1.22, 1.2, 1.0), tufo * perto);
                q = p * 0.8; g = floor(q); f = frac(q) - 0.5; h = RuidoH(g + 71.0); float zona = Borda(RuidoN(p * 0.06 + 90.0), 0.6);
                float flor = step(0.8, h) * zona * (1.0 - smoothstep(0.12, 0.17, length(f)));
                float3 k = h < 0.88 ? float3(1.0, 0.82, 0.22) : (h < 0.94 ? float3(1.0, 0.93, 0.96) : float3(0.95, 0.42, 0.62)); c = lerp(c, k, flor * perto);
                // plantações em listras, estradas de terra e a água com espuma na beira
                float roca = m.b * 255.0, da = (0.5 - m.g) * 21.25, de = (0.5 - m.r) * 21.25, rr = Borda(roca, 120.0);
                if (rr > 0.0) { float z = RuidoN(floor(p / 46.0) * 3.1 + 5.0); float3 planta = z < 0.42 ? float3(0.86, 0.66, 0.2) : (z < 0.66 ? float3(0.42, 0.62, 0.2) : float3(0.72, 0.5, 0.62)); c = lerp(c, lerp(float3(0.42, 0.29, 0.17), planta, Borda(roca, 178.0)), rr); }
                float t = Corta(de, 0.0); c = lerp(c, c * 0.58, saturate(Corta(de, 0.6) - t)); if (t > 0.0) c = lerp(c, Terra(p), t);
                float a = Corta(da, 0.0), ba = Corta(da, 1.3) - a; c = lerp(c, float3(0.8, 0.7, 0.46), saturate(ba));
                if (a > 0.0) { float o = sin(da * 2.2 + _Vento.x * 1.1 + sin(p.x * 0.3) * 1.5), esp = max(Corta(-da, 0.55), step(0.82, o) * (1.0 - smoothstep(1.0, 4.2, -da))), fa = RuidoN(p * 0.16 + float2(_Vento.x * 0.16, 0.0)); float3 ag = lerp(float3(0.2, 0.6, 0.82), float3(0.1, 0.4, 0.72), smoothstep(0.0, 7.0, -da)); ag *= 1.0 + 0.1 * step(0.6, fa); c = lerp(c, lerp(ag, float3(0.92, 0.98, 1.0), esp), a); }
                return c;
            }
            float4 frag(passa i) : SV_Target
            {
                float2 p = float2(i.w.x, -i.w.z); float4 m = tex2D(_MainTex, i.uv); // o desenho do chão usa o eixo do jogo original
                float3 c; if (_Campo > 0.5) { c = Campo(i.cor.rgb, p, m.rgb); c = lerp(c, float3(0.62, 0.7, 0.82) + c * 0.35, _Neve * 0.9) * (1.0 - 0.3 * _Luta); } else c = Gramado(i.cor.rgb, p, m.rg) * (1.0 - 0.3 * _Luta);
                return float4(Bruma(c * Luz(normalize(i.n), i.w), i.fundo, i.w.y, 1.0), 1.0);
            }
            ENDCG
        }
    }
}
