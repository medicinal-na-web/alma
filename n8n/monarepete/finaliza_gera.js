// Gera finaliza.ts (codigo do subfluxo) a partir de finaliza_preparar.js e finaliza_fc.js.
const fs = require('fs'), le = f => JSON.stringify(fs.readFileSync(__dirname + '/' + f, 'utf8')), code = (v, nome, js) => `const ${v} = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: '${nome}', parameters: { mode: 'runOnceForAllItems', language: 'javaScript', jsCode: ${js} } } });\n`;
const equipe = fs.readFileSync(__dirname + '/equipe.ts', 'utf8'), login = equipe.split('\n').find(l => l.startsWith('const login ='));
fs.writeFileSync(__dirname + '/finaliza.ts', `import { workflow, node, trigger } from '@n8n/workflow-sdk';
const chama = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.1, config: { name: 'Quem chama', parameters: { inputSource: 'passthrough' } } });
const manual = trigger({ type: 'n8n-nodes-base.manualTrigger', version: 1, config: { name: 'Ensaio manual' } });
` + code('ensaio', 'Ensaio so de leitura', JSON.stringify("return [{ json: { passo: 'conferir', pedido: '10719110' } }];")) + code('preparar', 'Preparar', le('finaliza_preparar.js'))
+ `const pausa = node({ type: 'n8n-nodes-base.postgres', version: 2.6, config: { name: 'Pausa do Formula Certa', executeOnce: true, alwaysOutputData: true, onError: 'continueRegularOutput', credentials: { postgres: { id: 'bUBcM8qaeVfE6Bbg', name: 'Postgres Moby Producao' } }, parameters: { operation: 'executeQuery', query: "SELECT EXISTS (SELECT 1 FROM public.monica_config WHERE chave IN ('fc_pausa_ate', 'fc_pausa_pipao_ate') AND valor::timestamptz > now()) AS em_pausa", options: {} } } });
${login}
` + code('fc', 'Fim no Formula Certa', le('finaliza_fc.js'))
+ `const anota = node({ type: 'n8n-nodes-base.dataTable', version: 1.1, config: { name: 'Anota', onError: 'continueRegularOutput', parameters: { resource: 'row', operation: 'insert', dataTableId: { __rl: true, mode: 'id', value: 'a07OYEnq9jPIWdg8' }, columns: { mappingMode: 'defineBelow', matchingColumns: [], schema: [], value: { template: "={{ 'finalizacao ' + $json.passo }}", saida: 'nada enviado', http: '={{ String($json.ok) }}', resposta: "={{ $json.motivo + ' | ' + ($json.status_nome || '-') + ' | humano: ' + String($json.humano) }}" } } } } });
` + code('devolve', 'Devolve', JSON.stringify("return [{ json: $('Fim no Formula Certa').first().json }];"))
+ `export default workflow('alma-monarepete-fim', 'ALMA - MONAREPETE: fim do atendimento (so 10719110, nao envia)').add(chama).to(preparar).to(pausa).to(login).to(fc).to(anota).to(devolve).add(manual).to(ensaio).to(preparar);
`);
