// A fumaça roxa e vermelha que sai da mata no começo da horda: rolos de desenho animado, com tinta em volta, num anel por cima das árvores
Shader "Torre/Fumaca"
{
    Properties
    {
        _K ("Quanto", Float) = 1
        _T ("Tempo", Float) = 0
        _Beira ("Beira da mata", Float) = 131
    }
    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" }
        Pass
        {
            Cull Off ZWrite Off ZTest LEqual Blend SrcAlpha OneMinusSrcAlpha
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            float _K, _T, _Beira;
            struct entra { float4 vertex : POSITION; };
            struct passa { float4 pos : SV_POSITION; float3 w : TEXCOORD0; };
            passa vert(entra v) { passa o; o.w = mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0)).xyz; o.pos = mul(UNITY_MATRIX_VP, float4(o.w, 1.0)); return o; }
            // rolos redondos: a distância até o centro mais perto de uma grade torta, em dois tamanhos
            float Rolos(float2 p, float t)
            {
                float2 g = floor(p), f = p - g; float d = 0.0;
                for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++)
                {
                    float2 o = float2(j, k); float h = RuidoH(g + o + 3.0), u = RuidoH(g + o + 41.0); float2 c = o + 0.5 + 0.28 * float2(sin(t * (0.5 + h) + h * 40.0), cos(t * (0.4 + u) + u * 40.0)); float r = 0.62 + 0.24 * h;
                    d = max(d, 1.0 - length(f - c) / r);
                }
                return d;
            }
            float Altura(float2 p)
            {
                float r = length(p), t = _T; float2 q = p - normalize(p) * -t * 1.6; q += 5.0 * float2(RuidoN(p * 0.05 + t * 0.12) - 0.5, RuidoN(p * 0.05 + 30.0 - t * 0.1) - 0.5);
                float onda = (RuidoN(p * 0.045 + t * 0.05) - 0.5) * 18.0, m = (r - _Beira - 9.0 + onda) / 25.0, forma = 1.0 - m * m; // um anel de beira solta
                return 0.62 * Rolos(q / 15.0, t) + 0.3 * Rolos(q / 7.0 + 9.0, t * 1.3) + forma * 1.15 - 0.86 + (_K - 1.0) * 1.5;
            }
            float4 frag(passa i) : SV_Target
            {
                float2 p = i.w.xz; float a = Altura(p), w = max(fwidth(a), 0.004); if (a < -0.3) discard;
                float luz = Altura(p + float2(-2.8, 2.8)) - a; // de que lado está cada rolo, para a sombra chapada
                float dentro = saturate((length(p) - _Beira + 12.0) / 30.0); float3 c = lerp(float3(0.86, 0.3, 0.42), float3(0.52, 0.27, 0.64), dentro);
                c = lerp(c, c * 0.68, smoothstep(0.03, 0.03 + w, luz)); c = lerp(c, c * 1.28 + 0.05, smoothstep(0.06, 0.06 + w, -luz) * smoothstep(0.2, 0.2 + w, a));
                c = lerp(float3(0.12, 0.03, 0.13), c, smoothstep(0.0, w, a)); float tinta = smoothstep(-0.05 - w, -0.05, a); return float4(lerp(float3(0.5, 0.2, 0.46), c, tinta), max(tinta * 0.97, 0.42 * smoothstep(-0.28, -0.28 + w, a) * step(0.3, _K)));
            }
            ENDCG
        }
    }
}
