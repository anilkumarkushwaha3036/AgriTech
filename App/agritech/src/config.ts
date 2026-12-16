import { NativeModules, Platform } from 'react-native';

// Deployed Express origin. Switch to HTTPS before using real credentials.
// Set to an empty string to use the local Express server in development.
const serverOrigin: string = 'http://13.201.19.147:8080';
const backendPort = 5000;

function developmentServer() {
  // A phone using Metro over Wi-Fi can reach Express at the same LAN address.
  const source = NativeModules.SourceCode;
  const bundleUrl =
    source?.getConstants?.()?.scriptURL ?? source?.scriptURL ?? '';
  const host = /^https?:\/\/([^/:]+)/i.exec(bundleUrl)?.[1];
  const lan =
    host &&
    /^(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}$/.test(
      host,
    );
  const local = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
  return `http://${lan ? host : local}:${backendPort}`;
}

const remote = serverOrigin
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');
export const API_ORIGIN = remote || (__DEV__ ? developmentServer() : '');
