import { ObjectId } from "mongodb";
export type Role = "user" | "seller" | "admin";
export type SellerStatus = "none" | "pending" | "approved" | "rejected";
export type ListingStatus = "pending" | "approved" | "rejected" | "sold";
export interface User {
  _id: ObjectId; name: string; email: string; role: Role; sellerStatus: SellerStatus;
  profileImage?: string; phone?: string; address?: string; businessName?: string;
  businessDescription?: string; isBanned: boolean; createdAt: Date; updatedAt: Date;
}
export interface Listing {
  _id: ObjectId; title: string; description: string; images: string[]; price: number;
  categoryId: ObjectId; condition: "new" | "like-new" | "good" | "fair";
  location: string; sellerId: ObjectId; status: ListingStatus; isFeatured: boolean;
  views: number; createdAt: Date; updatedAt: Date;
}
