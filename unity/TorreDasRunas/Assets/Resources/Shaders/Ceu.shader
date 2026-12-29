Shader "Torre/Ceu"
{
    SubShader
    {
        Tags { "RenderType"="Background" "Queue"="Background" }
        Pass
        {
            Cull Off ZWrite Off ZTest Always
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float4 _CeuAlto, _CeuBaixo, _CeuBrilho, _DirSol, _DirLua; // _DirSol.w: força do sol; _DirLua.w: força da lua
            float _Giro;
            struct passa { float4 pos : SV_POSITION; float3 d : TEXCOORD0; };
            passa vert(float4 vertex : POSITION)
            {
                passa o; o.d = vertex.xyz; o.pos = mul(UNITY_MATRIX_VP, float4(_WorldSpaceCameraPos + vertex.xyz * 40.0, 1.0)); return o;
            }
            float Volta(float i, float n) { return i - n * floor(i / n); }
            float Serra(float a, float n, float s) { float x = a / 6.283185 * n, i = floor(x), f = frac(x); return lerp(RuidoH(float2(Volta(i, n), s)), RuidoH(float2(Volta(i + 1.0, n), s)), f) - 0.5 * abs(f - 0.5); }
            float3 Nuvem(float3 c, float3 d, float k)
            {
                float2 p = d.xz / (max(d.y, 0.0) + 0.2 + k * 0.12) * (1.5 + k * 1.1) + float2(_Vento.x * (0.010 + k * 0.012), _Vento.x * 0.004) + k * 17.0 + _Giro * 0.12 * (1.0 - k);
                float v = RuidoN(p) * 0.55 + RuidoN(p * 2.3 + 3.0) * 0.3 + RuidoN(p * 5.1) * 0.15, w = max(fwidth(v), 0.003), l = 0.6 - k * 0.02, some = smoothstep(0.02, 0.1, d.y) * (1.0 - smoothstep(0.55, 0.85, d.y));
                float3 u = float3(1.0, 1.0, 1.0), nu = lerp(lerp(c, u, 0.5), lerp(u, _CeuBrilho.rgb, 0.25), smoothstep(l + 0.045 - w, l + 0.045 + w, v));
                return lerp(c, nu, smoothstep(l - w, l + w, v) * some * (0.18 + 0.62 * _DirSol.w) * (1.0 - k * 0.35));
            }
            float3 Serras(float3 c, float3 d, float k)
            {
                float a = atan2(d.x, d.z) + 3.1416 + _Giro * (0.05 + k * 0.05), n = k < 0.5 ? 38.0 : 25.0, y = (k < 0.5 ? 0.175 : 0.125) + 0.13 * Serra(a, n, 3.0 + k) + 0.035 * Serra(a, n * 4.0, 9.0 + k), w = max(fwidth(d.y), 0.0008);
                float3 cor = lerp(_CeuBaixo.rgb, _CeuAlto.rgb, k < 0.5 ? 0.3 : 0.48); cor = lerp(cor, cor + 0.1, smoothstep(-w, w, d.y - y + 0.028 + 0.03 * RuidoN(d.xz * 30.0 + k)));
                return lerp(c, cor, 1.0 - smoothstep(y - w, y + w, d.y));
            }
            float4 frag(passa i) : SV_Target
            {
                float3 d = normalize(float3(i.d.x, i.d.y, -i.d.z)); float h = saturate(d.y), b = pow(h, 0.55), q = floor(b * 6.0) / 6.0; b = lerp(b, q + smoothstep(0.0, 1.0, frac(b * 6.0)) / 6.0, 0.55);
                float3 c = lerp(_CeuBaixo.rgb, _CeuAlto.rgb, b); float s = max(dot(d, _DirSol.xyz), 0.0); c += _CeuBrilho.rgb * (pow(s, 6.0) * 0.55 + pow(s, 60.0) * 0.5) * _DirSol.w;
                // estrelas
                float2 e = float2(atan2(d.x, d.z) * 40.0, d.y * 60.0), g = floor(e); float r = RuidoH(g + 5.0); float2 f = frac(e) - 0.5 - (float2(RuidoH(g + 17.0), RuidoH(g + 29.0)) - 0.5) * 0.6;
                c += float3(0.91, 0.88, 0.8) * step(0.86, r) * (1.0 - smoothstep(0.05, 0.11, length(f))) * max(0.0, _DirLua.w * 1.2 - 0.2) * smoothstep(0.05, 0.2, d.y) * (1.0 - smoothstep(0.85, 0.95, d.y));
                // disco do sol e da lua
                c += float3(1.0, 0.95, 0.8) * (smoothstep(0.9965, 0.9975, s) + 0.35 * smoothstep(0.985, 1.0, s)) * _DirSol.w;
                float m = max(dot(d, _DirLua.xyz), 0.0); c += (float3(0.35, 0.42, 0.7) * pow(m, 18.0) * 0.4 + float3(0.94, 0.92, 0.86) * smoothstep(0.9975, 0.9982, m)) * _DirLua.w;
                c = Nuvem(c, d, 0.0); c = Nuvem(c, d, 1.0); c = Serras(c, d, 0.0); c = Serras(c, d, 1.0); return float4(c, 1.0);
            }
            ENDCG
        }
    }
}
