# Backup, restauração e continuidade

Dados D1 devem usar backup gerenciado/ponto no tempo quando contratado, com cópia lógica periódica cifrada em conta separada. Segredos e tokens nunca entram em exportações documentais. A restauração ocorre primeiro em ambiente isolado, seguida por integridade referencial, contagem por tabela, amostra funcional e rotação de credenciais se houver suspeita.

Teste de restauração trimestral é obrigatório antes de produção. O resultado registra data, backup usado, RPO atingido, RTO atingido, checksums, desvios e responsável. A ativação real depende da infraestrutura do provedor e permanece bloqueio externo.
