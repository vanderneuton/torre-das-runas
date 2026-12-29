Shader "Torre/Desenho"
{
    Properties
    {
        _MainTex ("Desenho", 2D) = "white" {}
        _Cor ("Cor", Color) = (1,1,1,1)
        _Emi ("Brilho próprio", Color) = (0,0,0,0)
        _Corte ("Corte", Float) = 0
        _Balanca ("Vento", Float) = 0
        _Montanha ("Montanha", Float) = 0
        [Enum(UnityEngine.Rendering.CullMode)] _Lados ("Lados", Float) = 2
        _OF ("Camada", Float) = 0
        _OU ("Camada fina", Float) = 0
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Queue"="Geometry" }
        Pass
        {
            Cull [_Lados]
            Offset [_OF], [_OU]
            CGPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma target 3.0
            #include "Desenho.cginc"
            float4 frag(passa i, float lado : VFACE) : SV_Target { return Pinta(i, lado > 0 ? 1.0 : -1.0); }
            ENDCG
        }
    }
}
