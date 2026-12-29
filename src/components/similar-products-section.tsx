import { ProductShelf, type ShelfItem } from "./product-shelf";

export function SimilarProductsSection({ products, categoryName }: { products: ShelfItem[]; categoryName: string }) {
  return <ProductShelf title={"More in " + categoryName} items={products} />
}
