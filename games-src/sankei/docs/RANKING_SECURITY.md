# Segurança e operação do Salão

## Limites de confiança

O navegador simula a partida e pode ser alterado. O rótulo de validação `basic` significa que o servidor conferiu os dados recebidos. A categoria competitiva desativa as bênçãos e o retorno da loja no início, sem alterar as compras do perfil. O servidor recusa a indicação de bênçãos ou ressurreições nessa categoria. Não há prova criptográfica do cliente, replay ou simulação autoritativa. Um cliente adulterado ainda pode produzir dados plausíveis. Os limites por conta não impedem a criação de múltiplas identidades.

A [autenticação anônima](https://supabase.com/docs/guides/auth/auth-anonymous) usa o papel `authenticated`. O servidor deriva a identidade de `auth.uid()`. A primeira abertura do ranking ou o início de uma partida configurada pode criar uma sessão. O apelido e o envio ficam sujeitos à confirmação. Apelidos iguais são permitidos. A validação de caracteres e a lista de termos são uma moderação inicial. A política de retenção e o atendimento a pedidos de remoção devem ser definidos antes da operação pública.

O esquema `hall` é privado. Todas as tabelas têm [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) e negação para os papéis do navegador. A RPC restringe os comandos por identidade, usa `search_path` vazio e nomes qualificados. O campo de ordenação vem de uma lista fechada e filtros são parametrizados. A projeção omite UUID de conta e sessão, bloqueio, auditoria e motivos. A interface oculta a personagem secreta até o desbloqueio. Os IDs de conteúdo da build e os assets são dados públicos, logo este ocultamento é narrativo.

## Validação

Cada sessão congela categoria, modo, jogador, personagem, mapa, dificuldade, versão e regras. O registro trava a sessão e exige resumo coerente, duração compatível com o tempo de servidor, chefe final no tempo correto para vitória, inteiros seguros, níveis, espaços, pares, itens, banimentos, conhecimentos e melhorias elegíveis. O dano é efetivo. O banco usa numeric e bigint, retornando dano, DPS e pontuação como texto decimal. O cliente recusa dano fora da precisão inteira segura de JavaScript.

Uma restrição única vincula sessão e resultado. Repetir o mesmo resumo recupera o recibo. Outro resumo para a sessão encerrada é recusado. O bloqueio por conta aplica 90 operações por janela de um minuto e até 12 inícios por minuto. Limites avançados de dano, nível, tempo e abates encaminham casos extremos para revisão privada. Rejeições estruturais ficam em `hall.audit`. A operação precisa de monitoramento de abuso, limites de autenticação e revisão humana.

As consultas usam a temporada `sankei-1` e páginas de dez. Empates são resolvidos pelo registro mais antigo e pelo UUID do resultado. Semanal e mensal usam o início do período em UTC. O recorde na tela de fim é o histórico local do personagem, cenário, dificuldade e modo. No Salão o recorde próprio é o melhor resultado da identidade atual dentro dos filtros.

## Moderação pelo proprietário

Execute consultas no SQL Editor do projeto dedicado. Substitua cada marcador pelo UUID retornado na consulta. Operações com UUID de jogador atuam sobre a conta e operações com UUID de resultado atuam apenas sobre aquela partida.

```sql
select r.id, r.player, p.nickname, p.blocked, r.status, r.validation,
       r.score, s.hero, s.tier, s.category, s.version, s.rules, r.registered
from hall.results r join hall.sessions s on s.id=r.session_id
join hall.players p on p.player=r.player
order by (r.status='review') desc, r.registered desc limit 100;

select * from hall.audit order by at desc limit 100;
select hall.moderate('<id-do-resultado>', 'hidden', 'Aguardando análise');
select hall.moderate('<id-do-resultado>', 'invalid', 'Inconsistência confirmada');
select hall.moderate('<id-do-resultado>', 'visible', 'Revisão concluída');
select hall.moderate('<id-do-jogador>', 'block', 'Abuso confirmado');
select hall.moderate('<id-do-jogador>', 'unblock', 'Recurso aceito');
```

Execute apenas a ação desejada. A função requer privilégios SQL do proprietário, opera com os direitos do chamador e exige motivo. A auditoria mantém as ações anteriores. Bloquear uma conta impede novos envios. Para remover resultados já registrados, mude o estado de cada resultado afetado.
