# Painel de métricas da RIGRA

O painel corre apenas no computador onde for iniciado, no endereço http://127.0.0.1:8765.

Em PowerShell, execute `python painel.py`. O registo manual e a exportação CSV funcionam desde o primeiro arranque. No Windows, os dados ficam em `%LOCALAPPDATA%\RIGRA\Metricas\pedidos.sqlite3`.

## Ligar o Google Analytics

1. Active a Google Analytics Data API no projecto Google Cloud. Configure credenciais ADC e conceda acesso de leitura à propriedade GA4 da RIGRA à identidade usada.
2. Instale a dependência com `python -m pip install -r requirements.txt`.
3. Defina `$env:RIGRA_GA4_PROPERTY_ID = 'ID_NUMERICO_DA_PROPRIEDADE'` no PowerShell e execute `python painel.py`. O ID numérico aparece em Administração da propriedade GA4. O código de medição que começa por G- é diferente do ID da propriedade.

O painel consulta visualizações, utilizadores activos, origens das sessões e o evento existente `whatsapp_click` para cada página. Os cliques medidos dependem dos botões instrumentados no site. Registe pedidos, demonstrações, projectos e candidaturas confirmados separadamente. As quantidades registadas representam totais por data e etapa.
