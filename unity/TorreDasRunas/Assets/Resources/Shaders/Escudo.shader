// Escudo mágico: favos numa parede baixa que se curva para dentro e um círculo de runas no chão. Mostra a própria vida: a cor muda, os favos racham e caem.
Shader "Torre/Escudo"
{
    Properties { _Cor ("Cor", Color) = (0.25,0.86,0.8,1) }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent+5" }
        Pass
        {
            Cull Off ZWrite Off Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float4 _Cor;
            float4 _EscA; // tempo, batida, força, raio
            float4 _EscB; // altura (0 a 1), vida, favos em volta, engrossa na batalha
            float4 _EscC; // vista de cima, runas em volta
            float4 _Bate0, _Bate1, _Bate2, _Bate3; // ângulo, altura, há quanto tempo, força
            struct entra { float4 vertex : POSITION; };
            struct passa { float4 pos : SV_POSITION; float2 q : TEXCOORD0; };
            static const float FAVO = 4.2;
            passa vert(entra v)
            {
                passa o; o.q = v.vertex.xy; float a = v.vertex.x * 6.2831853, s = v.vertex.y; const float k = 0.0814487;
                float r = _EscA.w * (0.6 + 0.4 * _EscB.x) + (s < 0.0 ? -s * _EscB.w : -(1.0 - cos(s * k)) / k * (1.0 + 0.7 * _EscC.x) - s * 0.12 * _EscC.x), y = s <= 0.0 ? 0.09 : sin(s * k) / k * _EscB.x + 0.05;
                o.pos = mul(UNITY_MATRIX_VP, mul(unity_ObjectToWorld, float4(sin(a) * r, y, -cos(a) * r, 1.0))); return o;
            }
            float Sorte(float2 p) { return frac(sin(dot(p, float2(127.1, 311.7))) * 43758.5453); }
            float Risco(float2 p, float2 a, float2 b) { float2 d = b - a; return length(p - a - d * saturate(dot(p - a, d) / dot(d, d))); }
            float2 Mod(float2 x, float2 y) { return x - y * floor(x / y); }
            float Bate(float4 H, float2 id, float uN, float uR)
            {
                if (H.z > 0.8) return 0.0; float da = abs(frac(id.x / uN - H.x + 0.5) - 0.5) * uR * 6.2831853, r = length(float2(da, id.y * FAVO - H.y));
                return H.w * (1.0 - H.z / 0.8) * (1.0 - smoothstep(2.0, 4.0, abs(r - H.z * 22.0)));
            }
            float4 frag(passa i) : SV_Target
            {
                float uTime = _EscA.x, uHit = _EscA.y, uStr = _EscA.z, uR = _EscA.w, uVida = _EscB.y, uN = _EscB.z, uB = _EscB.w, uH = _EscC.x, uM = _EscC.y; float2 vQ = i.q; float3 uColor = _Cor.rgb;
                float pt = fwidth(vQ.y), pf = fwidth(vQ.x * uN) + fwidth(vQ.y / FAVO);
                float3 tinta = float3(0.02, 0.05, 0.10), clara = lerp(uColor, float3(1.0, 1.0, 1.0), 0.55);
                if (vQ.y < 0.0) // círculo de runas no chão: dois aros e uma runa em cada casa
                {
                    float t = -vQ.y, px = pt, c = vQ.x * uM, idc = floor(c); float2 q = float2((frac(c) - 0.5) * uR * 6.2831853 / uM / uB, t - 1.15);
                    float h = Sorte(float2(idc, 3.0)), h2 = Sorte(float2(idc, 9.0)), l = max(0.09, px * 0.75);
                    float r = Risco(q, float2(-0.3, -0.5), float2(-0.3, 0.5));
                    r = min(r, Risco(q, float2(-0.3, h > 0.5 ? 0.5 : -0.1), float2(0.35, h > 0.5 ? 0.1 : 0.4)));
                    r = min(r, h2 > 0.5 ? Risco(q, float2(0.35, h > 0.5 ? 0.1 : 0.4), float2(-0.3, -0.25)) : Risco(q, float2(0.35, -0.5), float2(0.35, 0.1)));
                    float aro = min(abs(t - 0.22), abs(t - 2.05)), forma = min(r - l, aro - max(0.13, px * 0.8));
                    float dentro = 1.0 - smoothstep(0.0, px, forma), fora = 1.0 - smoothstep(0.12, 0.12 + px, forma), acesa = step(0.72, sin(vQ.x * 18.849556 - uTime * 0.7));
                    float3 cr = lerp(tinta, lerp(uColor, clara, max(acesa, uHit)), dentro); float a = max(fora * (0.35 + 0.65 * uStr), 0.16 * uStr * step(t, 2.05));
                    return float4(fora > 0.01 ? cr : uColor, a);
                }
                // favos: id = o centro do favo, g = o ponto dentro dele, d = distância até a beira
                float2 p = float2(vQ.x * uN, vQ.y / FAVO), s = float2(1.0, 1.7320508), fa = Mod(p, s) - s * 0.5, fb = Mod(p - s * 0.5, s) - s * 0.5, g = dot(fa, fa) < dot(fb, fb) ? fa : fb, id = p - g, q2 = abs(g);
                float d = 0.5 - max(q2.x, dot(q2, float2(0.5, 0.8660254))); float idx = id.x + 0.01; idx -= uN * floor(idx / uN);
                float2 casa = float2(floor(idx * 2.0 + 0.5), floor(id.y * 2.0 + 0.5)); float h = Sorte(casa), h2 = Sorte(casa + 17.0);
                float k = id.y > 1.5 ? lerp(0.45 + 0.3 * sin(uTime * 0.8 + h * 6.28) + 0.25 * h2, 0.85 + 0.15 * sin(uTime * 1.5 + h * 6.28), uH) : 1.0;
                k *= smoothstep(-0.05, 0.05, uVida - (h * 0.5 - 0.06)); d -= 0.5 * (1.0 - k) + 0.012; float px = max(pf * 0.5, 0.004); if (d < -px || k < 0.03) discard;
                float bate = max(max(Bate(_Bate0, id, uN, uR), Bate(_Bate1, id, uN, uR)), max(Bate(_Bate2, id, uN, uR), Bate(_Bate3, id, uN, uR)));
                px = min(px, 0.05); float racha = step(uVida, 0.3 + h2 * 0.62);
                float ondas = step(0.86, sin(id.x / uN * 12.566371 - uTime * 0.6 + id.y * 0.5)), tinge = max(0.022, px * 0.45), luz = max(0.085, px * 2.3);
                float beira = 1.0 - smoothstep(luz, luz + px, d), traco = 1.0 - smoothstep(tinge, tinge + px, d), v = g.x + g.y * 0.5;
                float brilho = step(abs(v + 0.17), 0.045) + step(abs(v + 0.06), 0.02);
                float3 cor = uColor * (0.62 + 0.22 * h + 0.22 * uStr * uStr); float al = 0.1 + 0.5 * uStr * uStr + 0.06 * uStr + 0.1 * h2;
                cor = lerp(cor, clara, saturate(brilho * 0.8 + ondas * 0.5)); al += (brilho * 0.22 + ondas * 0.14) * uStr;
                cor = lerp(cor, lerp(uColor, clara, 0.35), beira); al = lerp(al, 0.35 + 0.55 * uStr, beira); cor = lerp(cor, tinta, traco); al = lerp(al, 0.3 + 0.55 * uStr, traco);
                if (racha > 0.5) { float r = length(g), an = atan2(g.y, g.x + 1e-5) + 0.4 * sin(r * 24.0 + h * 9.0), f = abs(sin(an * 1.5 + h * 6.28)) * (r + 0.04), lf = max(0.022, px * 0.6), fio = 1.0 - smoothstep(lf, lf + px, f); cor = lerp(cor * 0.92, tinta, fio * (1.0 - beira) * (1.0 - 0.45 * uH)); al = max(al, fio * (0.3 + 0.55 * uStr)); }
                float pisca = max(bate, uHit * 0.35); cor = lerp(cor, float3(1.0, 1.0, 1.0), pisca * (1.0 - traco)); al = max(al, pisca * 0.9);
                return float4(cor, al * smoothstep(-px, 0.0, d));
            }
            ENDCG
        }
    }
}
