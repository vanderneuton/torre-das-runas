// _Tipo: 0 lago do castelo, 1 queda da cachoeira, 2 rio
Shader "Torre/Agua"
{
    Properties { _Tipo ("Tipo", Float) = 0 _R ("Raio do lago", Float) = 6.2 _OF ("Camada", Float) = 0 _OU ("Camada fina", Float) = 0 }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry+10" }
        Pass
        {
            Cull Off Offset [_OF], [_OU] Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float _Tipo, _R;
            struct entra { float4 vertex : POSITION; float4 color : COLOR; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; float2 p : TEXCOORD1; float2 f : TEXCOORD2; float3 w : TEXCOORD3; float4 cor : COLOR; };
            passa vert(entra v)
            {
                passa o; float3 w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(w, 1.0));
                o.f = float2(-mul(UNITY_MATRIX_V, float4(w, 1.0)).z, w.y); o.uv = v.uv; o.w = w; o.cor = v.color; o.p = float2(v.vertex.x, -v.vertex.z); return o;
            }
            float Sorte(float x) { return frac(sin(x * 91.7) * 437.5); }
            float4 Lago(passa i)
            {
                float t = _Vento.x; float2 p = i.p; float a = atan2(-p.y, p.x), beira = _R * (1.0 + 0.12 * sin(a * 3.0 + 1.0) + 0.07 * sin(a * 5.0)), d = length(p) / beira, e = d + 0.025 * sin(a * 7.0 + t * 0.8);
                float3 c = lerp(float3(0.07, 0.38, 0.72), float3(0.13, 0.56, 0.86), smoothstep(0.45, 0.47, e)); c = lerp(c, float3(0.36, 0.83, 0.93), smoothstep(0.72, 0.74, e));
                float2 q = p * float2(0.55, 1.15) + float2(t * 0.25, 0.0); q.x += floor(q.y) * 0.5; float2 f = frac(q) - 0.5;
                float liga = step(0.62, frac(sin(dot(floor(q), float2(12.9898, 78.233))) * 43758.5453)), arco = liga * (1.0 - step(0.06, abs(f.y - 0.88 * f.x * f.x + 0.08))) * (1.0 - step(0.3, abs(f.x)));
                c = lerp(c, float3(0.75, 0.95, 1.0), arco * 0.85); c = lerp(c, float3(0.93, 0.99, 1.0), smoothstep(0.915, 0.93, d + 0.018 * sin(a * 11.0 + t * 2.0)));
                c = lerp(c, float3(0.8, 0.96, 1.0), (1.0 - step(0.012, abs(d - 0.83 - 0.02 * sin(t * 1.3)))) * step(0.1, sin(a * 9.0 + t * 0.6)));
                float raxa = step(0.96, abs(sin(p.x * 2.1 + sin(p.y * 1.3) * 2.0))) + step(0.97, abs(sin(p.y * 1.7 - p.x * 0.6)));
                c = lerp(c, float3(0.74, 0.88, 0.96) + 0.1 * smoothstep(0.5, 1.0, d) - raxa * 0.18, _Neve * 0.92);
                c = lerp(c, float3(0.05, 0.17, 0.32), smoothstep(0.978, 0.988, d)); c *= lerp(float3(1.0, 1.0, 1.0), float3(0.28, 0.34, 0.6), _Nevoa.z);
                return float4(Bruma(c, i.f.x, i.f.y, 1.0), 1.0);
            }
            // a água que cai é a mesma do lago do mapa: u atravessado, v em metros descendo; cor.r espuma, cor.g quanto cai
            float4 Queda(passa i)
            {
                float2 u = i.uv; float t = _Vento.x, cai = i.cor.g, esp = i.cor.r, x = u.x * 11.0 + 0.5 * sin(u.y * 0.32 + u.x * 6.0), k = floor(x), fx = frac(x) - 0.5, vel = lerp(3.0, 11.0, cai) * (0.85 + 0.3 * Sorte(k)), y = u.y - t * vel;
                float3 c = lerp(float3(0.2, 0.6, 0.82), float3(0.1, 0.4, 0.72), step(0.45, RuidoN(float2(u.x * 5.0, y * 0.11))) * 0.75); c = lerp(c, float3(0.34, 0.74, 0.9), step(0.62, RuidoN(float2(u.x * 14.0 + 5.0, y * 0.14 + 9.0))) * 0.8);
                float comp = frac(y / (9.0 + 6.0 * Sorte(k + 9.0)) + Sorte(k + 3.0)), fio = step(0.35, Sorte(k + 7.0)) * step(abs(fx), 0.26 * sin(saturate(comp / 0.55) * 3.1416)); c = lerp(c, float3(0.92, 0.98, 1.0), fio * lerp(0.35, 0.95, cai));
                float beira = min(u.x, 1.0 - u.x) * 2.0, onda = RuidoN(float2(u.x * 16.0, u.y * 0.9 - t * 3.0)); c = lerp(c, float3(0.92, 0.98, 1.0), saturate(step(beira, 0.05 + 0.05 * onda) * step(0.05, cai) + step(1.02, esp + onda * 0.72)));
                c = lerp(c, float3(0.8, 0.9, 1.0), _Neve * 0.35); return float4(Bruma(c * Luz(float3(0.0, 1.0, 0.0), i.w), i.f.x, i.f.y, 1.0), lerp(1.0, smoothstep(0.0, 0.12, beira), step(cai, 0.04) * step(20.0, u.y)) * (1.0 - smoothstep(0.0, 1.0, step(cai, 0.04) * step(20.0, u.y) * step(onda, 0.42) * (1.0 - step(0.35, esp)))));
            }
            float4 Rio(passa i)
            {
                float2 u = i.uv; float w = sin(u.y * 60.0 - _Vento.x * 5.0 + sin(u.x * 9.0) * 1.5); float3 c = lerp(float3(0.27, 0.55, 0.83), float3(0.62, 0.86, 1.0), smoothstep(0.75, 1.0, w) * 0.8);
                c = lerp(c, float3(0.13, 0.2, 0.3), smoothstep(0.35, 0.5, abs(u.x - 0.5))); return float4(c * lerp(1.0, 0.45, _Nevoa.z), 1.0);
            }
            float4 frag(passa i) : SV_Target { float4 a = Lago(i), b = Queda(i), c = Rio(i); return _Tipo < 0.5 ? a : (_Tipo < 1.5 ? b : c); }
            ENDCG
        }
    }
}
