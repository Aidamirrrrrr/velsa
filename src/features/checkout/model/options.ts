export type CheckoutOptions = {
  sessionTag:string;
  addresses:Array<{id:string;address:string}>;
  delivery:string[];
  payment:string[];
};
