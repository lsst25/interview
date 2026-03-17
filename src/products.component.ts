// Types
type Currency = "EUR" | string;

interface Product {
  id: number;
  name: string;
  price: number;
  currency: Currency;
  description: string;
  imageUrl: string;
  inStock: boolean;
}

interface CartItem {
  product: Product;
  quantity: number;
}

// product-card.component.ts
@Component({
  selector: "app-product-card",
  template: `
    <div *ngIf="!productId"></div>
    <div *ngIf="productId" class="product-card">
      <div *ngIf="loading" class="product-card__loading">Loading...</div>

      <div *ngIf="!loading && error" class="product-card__error">{{ error }}</div>

      <div *ngIf="!loading && !error && product" class="product-card__content">
        <img [src]="product.imageUrl" class="product-card__content__image" />
        <div class="product-card__content__name">{{ product.name }}</div>
        <div class="product-card__content__description">{{ product.description }}</div>
        <div class="product-card__content__footer">
          <span class="product-card__content__footer__price">
            {{ product.price }} {{ product.currency }}
          </span>
          <span *ngIf="!product.inStock" class="product-card__content__footer__out-of-stock">
            Out of stock
          </span>
        </div>
      </div>
    </div>
  `,
})
export class ProductCardComponent implements OnInit {
  @Input() productId: number | null = null;

  product: Product | null = null;
  loading = false;
  error: string | null = null;

  constructor(private http: HttpClient) {}

  ngOnInit(): void {
    if (this.productId) {
      this.fetchProduct();
    }
  }

  async fetchProduct(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      const response = await fetch(`/api/products/${this.productId}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch product: ${response.statusText}`);
      }

      this.product = await response.json();
    } catch (e) {
      this.error = e instanceof Error ? e.message : "Something went wrong";
    } finally {
      this.loading = false;
    }
  }
}

// product-list.component.ts
@Component({
  selector: "app-product-list",
  template: `
    <div class="product-list">
      <div *ngIf="loading" class="product-list__loading">Loading products...</div>

      <div *ngIf="!loading && error" class="product-list__error">{{ error }}</div>

      <div *ngIf="!loading && !error && products.length === 0" class="product-list__empty">
        No products found
      </div>

      <div *ngIf="!loading && !error && products.length > 0" class="product-list__grid">
        <input
          [(ngModel)]="searchQuery"
          class="product-list__search"
          placeholder="Search products..."
        />
        <app-product-card
          *ngFor="let product of getFilteredProducts(); let i = index"
          [productId]="product.id"
        ></app-product-card>
      </div>
    </div>
  `,
})
export class ProductListComponent implements OnInit {
  products: Product[] = [];
  loading = false;
  error: string | null = null;
  searchQuery = "";

  constructor(private http: HttpClient) {}

  getFilteredProducts(): Product[] {
    if (!this.searchQuery) {
      return this.products;
    }

    return this.products.filter((product) =>
      product.name.toLowerCase().includes(this.searchQuery.toLowerCase())
    );
  }

  ngOnInit(): void {
    this.fetchProducts();
  }

  async fetchProducts(): Promise<void> {
    this.loading = true;
    this.error = null;

    try {
      const response = await fetch("/api/products");

      if (!response.ok) {
        throw new Error(`Failed to fetch products: ${response.statusText}`);
      }

      this.products = await response.json();
    } catch (e) {
      this.error = e instanceof Error ? e.message : "Something went wrong";
    } finally {
      this.loading = false;
    }
  }
}

// checkout-form.component.ts
@Component({
  selector: "app-checkout-form",
  template: `
    <form class="checkout" (ngSubmit)="submitOrder()">
      <div class="checkout__error" *ngIf="error">{{ error }}</div>

      <select [(ngModel)]="paymentMethod" name="paymentMethod" class="checkout__method" (ngModelChange)="onPaymentMethodChange()">
        <option value="credit_card">Credit Card</option>
        <option value="paypal">PayPal</option>
        <option value="bank_transfer">Bank Transfer</option>
      </select>

      <div *ngIf="paymentMethod === 'credit_card'" class="checkout__fields">
        <input [(ngModel)]="cardNumber" name="cardNumber" placeholder="Card number" />
        <input [(ngModel)]="cardExpiry" name="cardExpiry" placeholder="MM/YY" />
        <input [(ngModel)]="cardCvv" name="cardCvv" placeholder="CVV" />
      </div>

      <div *ngIf="paymentMethod === 'paypal'" class="checkout__fields">
        <input [(ngModel)]="paypalEmail" name="paypalEmail" placeholder="PayPal email" />
      </div>

      <div *ngIf="paymentMethod === 'bank_transfer'" class="checkout__fields">
        <input [(ngModel)]="bankAccount" name="bankAccount" placeholder="Account number" />
        <input [(ngModel)]="bankRouting" name="bankRouting" placeholder="Routing number" />
      </div>

      <button type="submit" [disabled]="processing">
        {{ processing ? "Processing..." : "Place Order" }}
      </button>
    </form>
  `,
})
export class CheckoutFormComponent {
  @Input() items: CartItem[] = [];

  paymentMethod: "credit_card" | "paypal" | "bank_transfer" = "credit_card";
  cardNumber = "";
  cardExpiry = "";
  cardCvv = "";
  paypalEmail = "";
  bankAccount = "";
  bankRouting = "";
  processing = false;
  error: string | null = null;

  onPaymentMethodChange(): void {
    // focus the first input when payment method changes
    setTimeout(() => {
      const input = document.querySelector(".checkout__fields input") as HTMLInputElement;
      if (input) {
        input.focus();
      }
    }, 50);
  }

  validatePayment(): boolean {
    if (this.paymentMethod === "credit_card") {
      if (!this.cardNumber || this.cardNumber.length !== 16) {
        this.error = "Invalid card number";
        return false;
      }
      if (!this.cardExpiry) {
        this.error = "Expiry date is required";
        return false;
      }
      if (!this.cardCvv || this.cardCvv.length !== 3) {
        this.error = "Invalid CVV";
        return false;
      }
      return true;
    } else if (this.paymentMethod === "paypal") {
      if (!this.paypalEmail || !this.paypalEmail.includes("@")) {
        this.error = "Invalid PayPal email";
        return false;
      }
      return true;
    } else if (this.paymentMethod === "bank_transfer") {
      if (!this.bankAccount) {
        this.error = "Bank account number is required";
        return false;
      }
      if (!this.bankRouting) {
        this.error = "Routing number is required";
        return false;
      }
      return true;
    }

    return false;
  }

  getPaymentPayload() {
    if (this.paymentMethod === "credit_card") {
      return {
        method: "credit_card",
        cardNumber: this.cardNumber,
        cardExpiry: this.cardExpiry,
        cardCvv: this.cardCvv,
      };
    } else if (this.paymentMethod === "paypal") {
      return {
        method: "paypal",
        email: this.paypalEmail,
      };
    } else if (this.paymentMethod === "bank_transfer") {
      return {
        method: "bank_transfer",
        accountNumber: this.bankAccount,
        routingNumber: this.bankRouting,
      };
    }
  }

  async submitOrder(): Promise<void> {
    this.error = null;

    if (!this.validatePayment()) {
      return;
    }

    this.processing = true;

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Api-Key": "sk_live_a1b2c3d4e5f6g7h8i9j0",
        },
        body: JSON.stringify({
          items: this.items,
          payment: this.getPaymentPayload(),
        }),
      });

      if (!response.ok) {
        throw new Error("Order failed");
      }
    } catch (e) {
      this.error = e instanceof Error ? e.message : "Something went wrong";
    } finally {
      this.processing = false;
    }
  }
}
