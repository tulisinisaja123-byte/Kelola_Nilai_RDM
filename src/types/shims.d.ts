declare module "xlsx-js-style" {
  const XLSX: any;
  export default XLSX;
  export const utils: any;
  export function writeFile(wb: any, filename: string, opts?: any): void;
  export function read(data: any, opts?: any): any;
}
