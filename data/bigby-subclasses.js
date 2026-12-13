'use strict';

// Tradução PT-BR do PDF fornecido pelo responsável.
(function () {
  const additions = [
  {
    "id": "bigby-caminho-do-gigante",
    "classId": "barbarian",
    "name": "Caminho do Gigante",
    "originalName": "Path of the Giant",
    "desc": "Bárbaros que trilham o Caminho do Gigante extraem seu poder das mesmas forças primordiais que os gigantes. Ao entrarem em Fúria, esses bárbaros transbordam poder elemental e crescem em tamanho, assumindo formas que evocam a glória dos gigantes. Alguns se parecem com versões ampliadas de si mesmos, talvez com um indício de energia elemental brilhando em seus olhos e ao redor de suas armas. Outros se transformam de maneira mais dramática, assumindo a aparência de um gigante verdadeiro ou uma forma semelhante à de um Elemental, envolta em fogo, gelo ou relâmpagos.",
    "sourcePage": 1,
    "source": {
      "title": "Bigby Presents: Glory of the Giants",
      "pages": "1–2",
      "chapter": "Path of the Giant — páginas do PDF fornecido (não do livro original)"
    },
    "features": [
      {
        "title": "PODER DO GIGANTE",
        "level": 3,
        "page": 1,
        "text": "Ao escolher este caminho, você aprende a falar, ler e escrever em Gigante, ou em outro idioma à sua escolha caso já conheça Gigante. Além disso, você aprende um truque à sua escolha: Druidismo ou Taumaturgia. Sabedoria é sua habilidade de conjuração para essa magia.",
        "sourceTitle": "Bigby Presents: Glory of the Giants"
      },
      {
        "title": "DEVASTAÇÃO DO GIGANTE",
        "level": 3,
        "page": 2,
        "text": "Suas Fúrias extraem força do poder primordial dos gigantes, transformando você em uma colossal força de destruição. Enquanto estiver em Fúria, você recebe os seguintes benefícios:\n\nArremesso Esmagador. Quando você acerta um ataque à distância com uma arma arremessada utilizando Força, pode adicionar seu bônus de dano da Fúria à rolagem de dano do ataque.\n\nEstatura Gigante. Seu alcance aumenta em 1,5 metro e, se você for menor que Grande, torna-se Grande, juntamente com tudo o que estiver vestindo. Se não houver espaço suficiente para aumentar seu tamanho, ele não muda.",
        "sourceTitle": "Bigby Presents: Glory of the Giants"
      },
      {
        "title": "CUTELO ELEMENTAL",
        "level": 6,
        "page": 2,
        "text": "Seu vínculo com o poder elemental dos gigantes se fortalece, e você aprende a imbuir armas com energia primordial.\n\nQuando entra em Fúria, você pode escolher uma arma que esteja empunhando e imbuí-la com um dos seguintes tipos de dano: ácido, frio, fogo, trovejante ou elétrico. Enquanto empunhar a arma imbuída durante sua Fúria, o tipo de dano da arma muda para o tipo escolhido, ela causa 1d6 de dano adicional desse tipo ao atingir um alvo e recebe a propriedade arremesso, com alcance normal de 6 metros e alcance longo de 18 metros. Se arremessar a arma, ela reaparece em sua mão imediatamente após acertar ou errar um alvo. Os benefícios da arma imbuída ficam suprimidos enquanto outra criatura a empunhar.\n\nEnquanto estiver em Fúria e segurando a arma imbuída, você pode usar uma ação bônus para mudar seu tipo de dano atual para outro dentre as opções acima.",
        "sourceTitle": "Bigby Presents: Glory of the Giants"
      },
      {
        "title": "IMPULSO PODEROSO",
        "level": 10,
        "page": 2,
        "text": "Sua conexão com a força dos gigantes permite que você arremesse tanto aliados quanto inimigos no campo de batalha. Como uma ação bônus enquanto estiver em Fúria, você pode escolher uma criatura de tamanho Médio ou menor dentro do seu alcance e movê-la para um espaço desocupado que possa ver a até 9 metros de você. Uma criatura involuntária deve ser bem-sucedida em um teste de resistência de Força (CD = 8 + seu bônus de proficiência + seu modificador de Força) para evitar o efeito.\n\nSe, ao final desse movimento, a criatura arremessada não estiver sobre uma superfície ou líquido capaz de sustentá-la, ela cai, sofre dano normalmente e fica caída ao aterrissar.",
        "sourceTitle": "Bigby Presents: Glory of the Giants"
      },
      {
        "title": "COLOSSO DEMIÚRGICO",
        "level": 14,
        "page": 2,
        "text": "O poder primordial da sua Fúria se intensifica. Quando entra em Fúria, seu alcance aumenta em 3 metros, seu tamanho pode aumentar para Grande ou Enorme (à sua escolha) e você pode usar seu Impulso Poderoso para mover criaturas de tamanho Grande ou menor.\n\nAlém disso, o dano adicional causado pela característica Cutelo Elemental aumenta para 2d6.",
        "sourceTitle": "Bigby Presents: Glory of the Giants"
      }
    ]
  }
];
  if (!window.GRIMORIO_SUBCLASSES) window.GRIMORIO_SUBCLASSES = [];
  const ids = new Set(window.GRIMORIO_SUBCLASSES.map(item => item.id));
  additions.forEach(item => {
    if (!ids.has(item.id)) {
      window.GRIMORIO_SUBCLASSES.push(item);
      ids.add(item.id);
    }
  });
})();
