using System.Security.Cryptography;
using System.Text;

namespace TreinoAPI.Services;

public static class TermosUsoService
{
    public const string Versao = "2026-11-28.1";

    public static string ObterTipoTermos(string tipoUsuario) => tipoUsuario == "ADMIN" ? "PERSONAL" : tipoUsuario;

    public static string ObterPoliticaPrivacidade() => """
        1. Dados tratados. A plataforma pode tratar dados de identificação e contato (nome, e-mail e telefone), credenciais protegidas, avaliações físicas, medidas corporais, objetivos, informações de saúde relatadas pelo aluno, treinos, registros de execução, relatos de dor/desconforto, mensagens, anexos, notificações e registros técnicos de segurança.

        2. Finalidades. Os dados são utilizados para criar e manter contas, organizar a consultoria, elaborar e acompanhar treinos, registrar evolução, responder dúvidas, proteger a plataforma, prevenir fraudes e abusos, analisar denúncias, cumprir obrigações legais e manter o funcionamento técnico do serviço.

        3. Acesso e compartilhamento. Dados de acompanhamento são acessíveis aos profissionais autorizados da equipe na medida necessária ao serviço. Denúncias de conversas e seus históricos ficam restritos a administradores autorizados. A plataforma pode utilizar fornecedores de hospedagem, armazenamento, envio de mensagens, notificações, segurança e infraestrutura como operadores, sujeitos a obrigações contratuais e de confidencialidade. Dados não são vendidos.

        4. Dados sensíveis. Informações sobre saúde, medidas e condições físicas podem constituir dados pessoais sensíveis. O tratamento deve observar as bases legais aplicáveis da LGPD, controles de acesso reforçados e a finalidade de acompanhamento contratada. O aluno deve evitar enviar informações que não sejam necessárias ao acompanhamento.

        5. Retenção. Os dados são mantidos pelo tempo necessário à prestação do serviço, segurança, defesa de direitos e cumprimento de obrigações legais. Conversas temporárias podem ser removidas após o período operacional informado no chat; quando houver denúncia, o snapshot necessário à análise poderá ser preservado pelo período necessário à apuração e defesa de direitos.

        6. Segurança. São adotadas medidas técnicas e administrativas proporcionais ao risco, como autenticação, controle de acesso, registros de auditoria e verificação de anexos. Nenhum sistema conectado à internet é capaz de garantir segurança absoluta. Incidentes relevantes serão tratados conforme a legislação e os procedimentos aplicáveis.

        7. Direitos do titular. Nos termos da LGPD, o titular pode solicitar confirmação de tratamento, acesso, correção, informação sobre compartilhamento, portabilidade quando aplicável, anonimização, bloqueio ou eliminação nos limites legais, além de informações sobre consentimento e sua revogação quando essa for a base utilizada. Solicitações devem ser encaminhadas pelo canal de atendimento indicado pela equipe no aplicativo.

        8. Crianças e adolescentes. O serviço deve ser utilizado conforme os requisitos legais de idade e, quando necessário, com participação e autorização do responsável legal.

        9. Atualizações. Esta política pode ser atualizada para refletir mudanças legais, técnicas ou operacionais. Alterações relevantes serão apresentadas no acesso seguinte e poderão exigir novo aceite.
        """;

    public static string HashAceite(string termos) => Hash(termos + "\n" + ObterPoliticaPrivacidade());

    public static (string Titulo, string Conteudo) Obter(string tipoUsuario)
    {
        if (tipoUsuario == "PERSONAL")
            return ("Termos de uso para profissionais", """
                1. A plataforma é uma ferramenta de apoio à consultoria e à comunicação entre a equipe e os alunos. O profissional deve atuar dentro de sua habilitação, respeitar os limites de sua atuação e não substituir avaliação médica ou atendimento de saúde quando estes forem necessários.

                2. O profissional acessará dados pessoais, avaliações, medidas, informações de saúde relatadas, treinos e conversas dos alunos exclusivamente para prestar o serviço contratado e executar suas atribuições na equipe. É proibido consultar, copiar, fotografar, exportar, compartilhar, publicar ou utilizar esses dados para finalidade própria ou de terceiros sem base legal e autorização adequada.

                3. O profissional deve proteger suas credenciais, utilizar dispositivos seguros, encerrar sessões em aparelhos compartilhados, comunicar imediatamente qualquer suspeita de acesso indevido e seguir os procedimentos internos de segurança e confidencialidade.

                4. O profissional é responsável por suas ações e omissões no tratamento de informações sob seu acesso. Se, após apuração e oportunidade de manifestação, ficar comprovado que o profissional causou ou contribuiu para vazamento, divulgação não autorizada, uso indevido ou exposição de informações pessoais de aluno, ele será responsabilizado na forma da legislação aplicável e poderá responder pelos danos que causar, além das medidas contratuais e administrativas cabíveis. Este termo não afasta a responsabilidade própria da plataforma ou da organização quando existente.

                5. É proibido destratar, constranger, assediar, discriminar, ameaçar ou retaliar alunos. Conversas podem ser denunciadas e analisadas por administradores autorizados, com acesso restrito e registro de auditoria.

                6. O profissional deve registrar informações verdadeiras, preservar o sigilo e não prometer resultados garantidos. A prescrição deve considerar os dados disponíveis e ser revista quando o aluno relatar dor, desconforto ou mudança relevante.

                7. O acesso poderá ser suspenso ou encerrado em caso de violação destes termos, sem prejuízo de apuração e das medidas legais cabíveis.

                8. Dados pessoais são tratados conforme o aviso de privacidade da plataforma e a legislação aplicável, incluindo a LGPD. O aceite registra ciência e concordância com estas regras; não substitui contrato de prestação de serviços nem orientação jurídica.
                """);

        if (tipoUsuario == "ALUNO")
            return ("Termos de uso para alunos", """
                1. A plataforma disponibiliza uma consultoria e acompanhamento individualizados, que podem incluir avaliações, orientações, treinos, dietas ou orientações nutricionais quando prestadas por profissional legalmente habilitado, mensagens e acompanhamento da evolução.

                2. O planejamento é elaborado considerando as informações, avaliações, objetivos e condições relatadas pelo próprio aluno. Por isso, treinos e orientações são pessoais e destinados exclusivamente ao aluno para quem foram prescritos. Não repasse, publique, venda, copie ou permita que outra pessoa execute seu planejamento como se fosse dela. Outra pessoa pode ter necessidades, limitações e condições diferentes.

                3. Em caso de dor aguda, desconforto anormal, tontura, falta de ar fora do esperado, formigamento ou qualquer sinal preocupante, interrompa a atividade e procure orientação de um profissional da academia ou da equipe pelo aplicativo. Em situação de urgência, procure atendimento de emergência. Não altere cargas ou exercícios para além do que foi orientado sem conversar com a equipe.

                4. O aluno deve informar com honestidade mudanças de saúde, dores, desconfortos, limitações, uso de medicamentos e outras informações relevantes. O aplicativo pode solicitar confirmações periódicas de bem-estar para ajudar a não esquecer esses relatos.

                5. O serviço de acompanhamento depende da vigência do plano e da regularidade dos pagamentos previstos no contrato ou na contratação. Se o pagamento for interrompido ou permanecer pendente após os prazos de regularização informados na contratação, o acesso aos recursos de acompanhamento incluídos no plano — incluindo acompanhamento profissional, treinos e orientações/dietas — será suspenso enquanto houver pendência, podendo o serviço ser encerrado em caso de cancelamento ou inadimplência persistente, respeitadas as condições contratadas e a legislação aplicável. O acesso poderá ser reativado após a regularização. Informações e registros já existentes serão tratados conforme a política de privacidade e obrigações legais.

                6. O aplicativo é uma ferramenta de apoio e não substitui atendimento médico, fisioterapêutico, nutricional ou de emergência. Orientações sobre alimentação e saúde serão fornecidas somente dentro da habilitação profissional de quem as prescreve.

                7. O aluno pode denunciar conversas inadequadas. A denúncia será disponibilizada exclusivamente a administradores autorizados para análise, podendo incluir o histórico necessário da conversa. O envio de denúncia não garante, por si só, que a infração será confirmada.

                8. Dados pessoais são tratados conforme o aviso de privacidade da plataforma e a legislação aplicável, incluindo a LGPD. O aceite destes termos não substitui o contrato comercial nem consentimentos específicos que sejam exigidos por lei.
                """);

        throw new ArgumentException("Tipo de usuário sem termos específicos.", nameof(tipoUsuario));
    }

    public static string Hash(string conteudo) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(conteudo)));
}
