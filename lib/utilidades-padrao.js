// Utilidade pública de Tijucas. Fonte: linktr.ee/tijucasvoluntarios (out/2026).
// Só vale enquanto o KV não tem a lista (dados.utilidades): a primeira gravação da admin, de qualquer coisa, copia esta lista para lá.
// O site tem uma cópia igual em window.UTILIDADES (contatos.js), como reserva quando a API cai. Mantenha as duas iguais.
//   t    telefone, só dígitos (0800 e números de 3 dígitos também)
//   zap  mostra o botão de WhatsApp; msg é o texto que já abre escrito
//   tel  mostra o botão de ligar
export const UTILIDADES_PADRAO = [
  {
    id: "samae", n: "Plantão SAMAE", d: "Água e esgoto", t: "48999892216", zap: true,
    msg: "Olá meu nome é *....* A matrícula do meu imóvel é *....* , o endereço é Rua *...* Número *...* Bairro *...*, próximo a *...* . Preciso de atendimento",
  },
  { id: "iluminacao", n: "Iluminação Pública", d: "Poste apagado ou com defeito", t: "08000052019", zap: true, tel: true },
  {
    id: "entulho", n: "Alô Entulho", d: "Coleta de entulho, com agendamento", t: "48991768316", zap: true,
    msg: "Olá meu nome é ... , preciso que venha coletar entulhos na Rua ... Número ..., Bairro ..., próximo a ...",
  },
  {
    id: "gor", n: "GOR", d: "Resgate de animais", t: "47997123641", zap: true,
    msg: "Olá meu nome é ... , tem um animal .... na Rua ... Número ..., Bairro ..., próximo a ...",
  },
];
