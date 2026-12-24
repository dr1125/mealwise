// O expo-router traz estas bibliotecas para menus laterais, que a app não usa.
// Sem a parte nativa, o APK fica menor e os caminhos cabem no limite do Windows.
const fora = { platforms: { android: null, ios: null } };
module.exports = { dependencies: { 'react-native-reanimated': fora, 'react-native-worklets': fora, 'react-native-gesture-handler': fora } };
