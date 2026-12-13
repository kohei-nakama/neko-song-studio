// The only place to configure analytics, song destinations, and reception.
// Keep reception disabled until the receiver, policies, and commercial hosting are approved.
window.NEKO_SITE_CONFIG = {
  analytics: { measurementId: 'G-4KZ5WK8MEL', debug: false },
  channelUrl: 'https://www.youtube.com/@nekosong_kouhei',
  songs: {
    youCan: {
      title: '君はできる、必ずできる',
      url: 'https://www.youtube.com/watch?v=t1rMK4Rj--0',
      verified: true,
      verifiedOn: '2026-09-13'
    },
    catKnows: {
      title: '猫は知っている',
      url: 'https://www.youtube.com/watch?v=XkligCLwXvM',
      verified: true,
      verifiedOn: '2026-09-13'
    }
  },
  gameRecommendations: [
    { min: 0, max: 49, catType: 'のんびりネコタイプ', requestedTitle: '猫スヤスヤ', songId: 'catKnows', mood: 'のんびり過ごす日の猫ソングを探してみよう。' },
    { min: 50, max: 99, catType: '食いしんぼネコタイプ', requestedTitle: '猫スナックRUN', songId: '', mood: 'おやつ気分にぴったりの猫ソングを探してみよう。' },
    { min: 100, max: 149, catType: 'すばしっこいネコタイプ', requestedTitle: 'てくてく猫', songId: '', mood: '軽やかな気分の猫ソングを探してみよう。' },
    { min: 150, max: null, catType: '覚醒ネコタイプ', requestedTitle: '猫魔神', songId: 'youCan', mood: '元気をくれる猫ソングを探してみよう。' }
  ],
  reception: {
    enabled: false,
    receiverVerified: false,
    policyApproved: false,
    commerceHostingApproved: false,
    endpoint: '',
    statusEndpoint: '',
    approvedOrigin: '',
    privacyUrl: '',
    monitorLimit: 3,
    timeoutMs: 12000
  }
};
