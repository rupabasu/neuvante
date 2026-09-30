"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createExpenseAction,
  updateExpenseAction,
  getExpenseByIdAction,
} from "@/actions/expenses";
import { Product, getProductsAction } from "@/actions/products";
import { generateLotNumber } from "@/lib/lot-number";
import { toast } from "sonner";
import { ProductBlock, PerfumeSizeRow } from "./inventory/types";
import { InventoryExpenseHeader } from "./inventory/InventoryExpenseHeader";
import { ConsignmentVendorCard } from "./inventory/ConsignmentVendorCard";
import { ConsignmentProductListCard } from "./inventory/ConsignmentProductListCard";
import { InventoryExpenseSummaryCard } from "./inventory/InventoryExpenseSummaryCard";
import { InventoryProductModal } from "./inventory/InventoryProductModal";

interface Props {
  initialProducts?: Product[];
  initialEditId?: string;
}

export function AddInventoryExpenseClient({ initialProducts = [], initialEditId }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = initialEditId || searchParams.get("editId");

  const [loading, setLoading] = useState(false);
  const [loadingExpense, setLoadingExpense] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [supplier, setSupplier] = useState("");
  const [logisticsCost, setLogisticsCost] = useState<number | string>("");
  const [note, setNote] = useState("");
  const [lotTitle, setLotTitle] = useState("");

  const [productBlocks, setProductBlocks] = useState<ProductBlock[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>(initialProducts);

  useEffect(() => {
    if (initialProducts.length > 0) {
      setAllProducts(initialProducts);
    } else {
      getProductsAction({ limit: 1000 }).then((res) => {
        if (res.success && res.data?.products) {
          setAllProducts(res.data.products);
        }
      });
    }
  }, [initialProducts]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBlockIndex, setEditingBlockIndex] = useState<number | null>(null);
  const [modalProductId, setModalProductId] = useState("");
  const [modalProductName, setModalProductName] = useState("");
  const [modalItems, setModalItems] = useState<PerfumeSizeRow[]>([
    { bottleSizeMl: 100, unitPrice: "", quantity: 1 },
  ]);

  // Load for edit
  useEffect(() => {
    if (!editId) return;
    setLoadingExpense(true);
    getExpenseByIdAction(editId).then((res) => {
      if (res.success && res.data) {
        const exp = res.data;
        if (exp.date) setDate(new Date(exp.date).toISOString().split("T")[0]);
        if (exp.productLot?.supplier) setSupplier(exp.productLot.supplier);
        else if (exp.items && exp.items[0]?.source) setSupplier(exp.items[0].source);
        if (exp.logisticsCost !== undefined) setLogisticsCost(exp.logisticsCost);
        if (exp.note) setNote(exp.note);
        if (exp.productLot?.title) setLotTitle(exp.productLot.title);

        if (exp.items && exp.items.length > 0) {
          const groupMap = new Map<
            string,
            { productId: string; productName: string; items: PerfumeSizeRow[] }
          >();

          exp.items.forEach((item) => {
            const matchedLotItem = exp.productLot?.items?.find(
              (li) =>
                (item.productId && li.productId === item.productId) ||
                (li.product?.name && item.name && li.product.name.trim().toLowerCase() === item.name.trim().toLowerCase())
            );
            const key = matchedLotItem?.productId || item.productId || item.name || "Fragrance";
            const sizeMl =
              matchedLotItem?.bottleSizeMl ||
              parseInt(item.size || "100") ||
              100;

            if (!groupMap.has(key)) {
              groupMap.set(key, {
                productId: matchedLotItem?.productId || item.productId || "",
                productName: item.name || matchedLotItem?.product?.name || "Fragrance",
                items: [],
              });
            }
            groupMap.get(key)!.items.push({
              id: item.id,
              bottleSizeMl: sizeMl,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
            });
          });

          const blocks: ProductBlock[] = Array.from(groupMap.values()).map(
            (g, idx) => ({
              id: `block-${idx}-${Date.now()}`,
              productId: g.productId,
              productName: g.productName,
              items: g.items,
            })
          );

          setProductBlocks(blocks);
        }
      } else {
        toast.error("Failed to load consignment for editing");
      }
      setLoadingExpense(false);
    });
  }, [editId]);

  const handleOpenAddModal = () => {
    setEditingBlockIndex(null);
    setModalProductId("");
    setModalProductName("");
    setModalItems([
      { bottleSizeMl: 100, unitPrice: "", quantity: 1 },
    ]);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (index: number) => {
    const block = productBlocks[index];
    if (!block) return;
    setEditingBlockIndex(index);
    setModalProductId(block.productId);
    setModalProductName(block.productName);
    setModalItems(
      block.items.map((it) => ({
        id: it.id,
        bottleSizeMl: it.bottleSizeMl,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
      }))
    );
    setIsModalOpen(true);
  };

  const handleRemoveBlock = (index: number) => {
    setProductBlocks((prev) => prev.filter((_, i) => i !== index));
    toast.success("Fragrance removed from consignment.");
  };

  const handleSaveModalProduct = () => {
    const newBlock: ProductBlock = {
      id:
        editingBlockIndex !== null
          ? productBlocks[editingBlockIndex].id
          : `block-${Date.now()}`,
      productId: modalProductId,
      productName: modalProductName,
      items: modalItems.map((it) => ({
        id: it.id,
        bottleSizeMl: Number(it.bottleSizeMl) || 100,
        unitPrice: Number(it.unitPrice) || 0,
        quantity: Number(it.quantity) || 1,
      })),
    };

    if (editingBlockIndex !== null) {
      setProductBlocks((prev) =>
        prev.map((b, i) => (i === editingBlockIndex ? newBlock : b))
      );
      toast.success("Fragrance block updated.");
    } else {
      setProductBlocks((prev) => [...prev, newBlock]);
      toast.success("Fragrance added to consignment.");
    }

    setIsModalOpen(false);
  };

  const calculateProductBlockSubtotal = (block: ProductBlock) => {
    return block.items.reduce(
      (sum, it) => sum + (Number(it.unitPrice) || 0) * (Number(it.quantity) || 0),
      0
    );
  };

  const inventoryItemsSubtotal = productBlocks.reduce(
    (sum, block) => sum + calculateProductBlockSubtotal(block),
    0
  );

  const totalVolumeMl = productBlocks.reduce((sum, block) => {
    return (
      sum +
      block.items.reduce(
        (bSum, it) =>
          bSum + (Number(it.bottleSizeMl) || 0) * (Number(it.quantity) || 0),
        0
      )
    );
  }, 0);

  const inventoryGrandTotal =
    inventoryItemsSubtotal + (Number(logisticsCost) || 0);

  const handleSaveExpense = async () => {
    if (!date) return toast.error("Please select a purchase date.");
    if (productBlocks.length === 0) {
      return toast.error("Please add at least one fragrance product.");
    }

    setLoading(true);

    // Each row becomes its own stock lot, so each gets its own lot number,
    // stamped with the consignment's purchase date.
    const flatItems: any[] = [];
    productBlocks.forEach((block) => {
      block.items.forEach((it) => {
        flatItems.push({
          id: it.id,
          productId: block.productId || undefined,
          name: block.productName,
          bottleSizeMl: Number(it.bottleSizeMl) || 100,
          size: `${it.bottleSizeMl}ml`,
          unitPrice: Number(it.unitPrice) || 0,
          quantity: Number(it.quantity) || 1,
          source: supplier.trim() || undefined,
          lotNumber: generateLotNumber(date),
        });
      });
    });

    const payload = {
      type: "PRODUCT" as const,
      date: new Date(date).toISOString(),
      logisticsCost: Number(logisticsCost) || 0,
      note: note.trim() || undefined,
      lotTitle: lotTitle.trim() || undefined,
      supplier: supplier.trim() || undefined,
      items: flatItems,
    };

    try {
      let res;
      if (editId) {
        res = await updateExpenseAction(editId, payload);
      } else {
        res = await createExpenseAction(payload);
      }

      if (res.success) {
        toast.success(
          editId
            ? "Consignment updated successfully!"
            : "Perfume consignment logged successfully!"
        );
        router.push("/admin/expenses");
        router.refresh();
      } else {
        toast.error(res.error || "Failed to save consignment expense.");
      }
    } catch {
      toast.error("An error occurred while saving.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6 font-sans">
      <InventoryExpenseHeader
        isEdit={!!editId}
        loading={loading}
        loadingExpense={loadingExpense}
        onBack={() => router.push("/admin/expenses")}
        onSave={handleSaveExpense}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Column (2 cols): Vendor Details & Product List */}
        <div className="lg:col-span-2 space-y-6">
          <ConsignmentVendorCard
            date={date}
            setDate={setDate}
            supplier={supplier}
            setSupplier={setSupplier}
            lotTitle={lotTitle}
            setLotTitle={setLotTitle}
            note={note}
            setNote={setNote}
          />

          <ConsignmentProductListCard
            productBlocks={productBlocks}
            onOpenAddModal={handleOpenAddModal}
            onOpenEditModal={handleOpenEditModal}
            onRemoveBlock={handleRemoveBlock}
            calculateProductBlockSubtotal={calculateProductBlockSubtotal}
          />
        </div>

        {/* Right Column (1 col): Logistics & Financial Summary */}
        <div className="lg:col-span-1 sticky top-20">
          <InventoryExpenseSummaryCard
            logisticsCost={logisticsCost}
            setLogisticsCost={setLogisticsCost}
            inventoryItemsSubtotal={inventoryItemsSubtotal}
            inventoryGrandTotal={inventoryGrandTotal}
            totalVolumeMl={totalVolumeMl}
          />
        </div>
      </div>

      {/* Product Selection & Variant Modal */}
      <InventoryProductModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingBlockIndex={editingBlockIndex}
        modalProductId={modalProductId}
        setModalProductId={setModalProductId}
        modalProductName={modalProductName}
        setModalProductName={setModalProductName}
        modalItems={modalItems}
        setModalItems={setModalItems}
        allProducts={allProducts}
        onSaveModalProduct={handleSaveModalProduct}
      />
    </div>
  );
}
