// Acabamento da imagem pronta: brilho em volta das luzes, raios de sol, cores mais vivas e cantos um pouco mais escuros. Nada fica desfocado
// _Passo: 0 separa o que brilha, 1 espalha, 2 junta tudo
Shader "Torre/Final"
{
    Properties { _MainTex ("Imagem", 2D) = "white" {} _Brilho ("Brilho", 2D) = "black" {} _Passo ("Passo", Float) = 2 }
    SubShader
    {
        Tags { "Queue"="Overlay" }
        Pass
        {
            Cull Off ZWrite Off ZTest Always
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Torre.cginc"
            sampler2D _MainTex; sampler2D _Brilho; float4 _MainTex_TexelSize, _Dir, _Raios; float _Passo; // _Dir: para onde espalha; _Raios: lugar do sol na tela (x, y), força e proporção da tela
            struct entra { float4 vertex : POSITION; float2 uv : TEXCOORD0; };
            struct passa { float4 pos : SV_POSITION; float2 uv : TEXCOORD0; };
            passa vert(entra v) { passa o; o.pos = mul(UNITY_MATRIX_VP, mul(unity_ObjectToWorld, float4(v.vertex.xyz, 1.0))); o.uv = v.uv; return o; }
            float3 Le(float2 u) { return tex2Dlod(_MainTex, float4(u, 0.0, 0.0)).rgb; }
            float3 Separa(float2 u)
            {
                float2 p = _MainTex_TexelSize.xy; float3 c = (Le(u + p * float2(-1, -1)) + Le(u + p * float2(1, -1)) + Le(u + p * float2(-1, 1)) + Le(u + p * float2(1, 1))) * 0.25;
                float m = max(c.r, max(c.g, c.b)), s = m - min(c.r, min(c.g, c.b)); return c * smoothstep(lerp(0.93, 0.66, _Nevoa.z), 1.0, m) * lerp(smoothstep(0.35, 0.7, s), smoothstep(0.02, 0.3, s) * 0.85 + 0.15, _Nevoa.z); // de dia só o que é bem colorido; nuvem e neve não
            }
            float3 Espalha(float2 u)
            {
                float3 c = Le(u) * 0.2270; c += (Le(u + _Dir.xy * 1.3846) + Le(u - _Dir.xy * 1.3846)) * 0.3162; c += (Le(u + _Dir.xy * 3.2308) + Le(u - _Dir.xy * 3.2308)) * 0.0703; return c;
            }
            float3 Junta(float2 u)
            {
                float3 c = Le(u), b = tex2Dlod(_Brilho, float4(u, 0.0, 0.0)).rgb; c = 1.0 - (1.0 - saturate(c)) * (1.0 - saturate(b * lerp(0.35, 0.9, _Nevoa.z)));
                float2 d = (u - _Raios.xy) * float2(_Raios.w, 1.0); float a = atan2(d.x, -d.y), t = _Vento.x * 0.05, r = smoothstep(0.35, 0.95, 0.5 + 0.3 * sin(a * 13.0 + t) + 0.2 * sin(a * 29.0 - t * 1.7)) * (1.0 - smoothstep(0.15, 1.15, length(d)));
                c += float3(1.0, 0.86, 0.55) * r * _Raios.z * (1.0 - c);
                float l = dot(c, float3(0.3, 0.59, 0.11)), s = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = saturate(lerp(float3(l, l, l), c, 1.0 + 0.16 * (1.0 - s)));
                float2 q = (u - 0.5) * 2.0; c *= 1.0 - 0.2 * smoothstep(0.75, 1.9, dot(q, q)); return c;
            }
            float4 frag(passa i) : SV_Target { float3 c = _Passo < 0.5 ? Separa(i.uv) : (_Passo < 1.5 ? Espalha(i.uv) : Junta(i.uv)); return float4(c, 1.0); }
            ENDCG
        }
    }
}
