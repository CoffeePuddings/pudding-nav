import type { NavCategory } from "./schema";

export interface CategoryTree {
  categoryById: Map<string, NavCategory>;
  roots: NavCategory[];
  childrenByParent: Map<string, NavCategory[]>;
}

/**
 * 将平铺的分类数组（带可选自引用外键 parentId）组织为两级树结构。
 * 若某个分类的 parentId 缺失或指向不存在的父级，自动兜底归为一级分类。
 */
export function buildCategoryTree(categories: NavCategory[]): CategoryTree {
  const sorted = [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
  const categoryById = new Map<string, NavCategory>(
    sorted.map((cat) => [cat.id, cat])
  );

  const roots: NavCategory[] = [];
  const childrenByParent = new Map<string, NavCategory[]>();

  for (const cat of sorted) {
    if (cat.parentId && cat.parentId !== cat.id && categoryById.has(cat.parentId)) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat);
      childrenByParent.set(cat.parentId, list);
    } else {
      roots.push(cat);
    }
  }

  return { categoryById, roots, childrenByParent };
}
