// ProductCard.vue
<script setup lang="ts">
import { ref, onMounted } from "vue";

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

const props = defineProps<{
  productId: number | null;
}>();

const product = ref<Product | null>(null);
const loading = ref(false);
const error = ref<string | null>(null);

async function fetchProduct() {
  loading.value = true;
  error.value = null;

  try {
    const response = await fetch(`/api/products/${props.productId}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch product: ${response.statusText}`);
    }

    product.value = await response.json();
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  if (props.productId) {
    fetchProduct();
  }
});
</script>

<template>
  <div v-if="!productId" />
  <div v-else class="product-card">
    <div v-if="loading" class="product-card__loading">Loading...</div>

    <div v-else-if="error" class="product-card__error">{{ error }}</div>

    <div v-else-if="product" class="product-card__content">
      <img :src="product.imageUrl" class="product-card__content__image" />
      <div class="product-card__content__name">{{ product.name }}</div>
      <div class="product-card__content__description">{{ product.description }}</div>
      <div class="product-card__content__footer">
        <span class="product-card__content__footer__price">
          {{ product.price }} {{ product.currency }}
        </span>
        <span v-if="!product.inStock" class="product-card__content__footer__out-of-stock">
          Out of stock
        </span>
      </div>
    </div>
  </div>
</template>

// ProductList.vue
<script setup lang="ts">
import { ref, onMounted } from "vue";

const products = ref<Product[]>([]);
const loading = ref(false);
const error = ref<string | null>(null);
const searchQuery = ref("");

function getFilteredProducts() {
  if (!searchQuery.value) {
    return products.value;
  }

  return products.value.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.value.toLowerCase())
  );
}

async function fetchProducts() {
  loading.value = true;
  error.value = null;

  try {
    const response = await fetch("/api/products");

    if (!response.ok) {
      throw new Error(`Failed to fetch products: ${response.statusText}`);
    }

    products.value = await response.json();
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  fetchProducts();
});
</script>

<template>
  <div class="product-list">
    <div v-if="loading" class="product-list__loading">Loading products...</div>

    <div v-else-if="error" class="product-list__error">{{ error }}</div>

    <div v-else-if="products.length === 0" class="product-list__empty">
      No products found
    </div>

    <div v-else class="product-list__grid">
      <input
        v-model="searchQuery"
        class="product-list__search"
        placeholder="Search products..."
      />
      <ProductCard
        v-for="(product, index) in getFilteredProducts()"
        :key="index"
        :product-id="product.id"
      />
    </div>
  </div>
</template>

// CheckoutForm.vue
<script setup lang="ts">
import { ref, watch } from "vue";

interface CartItem {
  product: Product;
  quantity: number;
}

const props = defineProps<{
  items: CartItem[];
}>();

const paymentMethod = ref<"credit_card" | "paypal" | "bank_transfer">("credit_card");
const cardNumber = ref("");
const cardExpiry = ref("");
const cardCvv = ref("");
const paypalEmail = ref("");
const bankAccount = ref("");
const bankRouting = ref("");
const processing = ref(false);
const error = ref<string | null>(null);

watch(paymentMethod, () => {
  // focus the first input when payment method changes
  setTimeout(() => {
    const input = document.querySelector(".checkout__fields input") as HTMLInputElement;
    if (input) {
      input.focus();
    }
  }, 50);
});

function validatePayment(): boolean {
  if (paymentMethod.value === "credit_card") {
    if (!cardNumber.value || cardNumber.value.length !== 16) {
      error.value = "Invalid card number";
      return false;
    }
    if (!cardExpiry.value) {
      error.value = "Expiry date is required";
      return false;
    }
    if (!cardCvv.value || cardCvv.value.length !== 3) {
      error.value = "Invalid CVV";
      return false;
    }
    return true;
  } else if (paymentMethod.value === "paypal") {
    if (!paypalEmail.value || !paypalEmail.value.includes("@")) {
      error.value = "Invalid PayPal email";
      return false;
    }
    return true;
  } else if (paymentMethod.value === "bank_transfer") {
    if (!bankAccount.value) {
      error.value = "Bank account number is required";
      return false;
    }
    if (!bankRouting.value) {
      error.value = "Routing number is required";
      return false;
    }
    return true;
  }

  return false;
}

function getPaymentPayload() {
  if (paymentMethod.value === "credit_card") {
    return {
      method: "credit_card",
      cardNumber: cardNumber.value,
      cardExpiry: cardExpiry.value,
      cardCvv: cardCvv.value,
    };
  } else if (paymentMethod.value === "paypal") {
    return {
      method: "paypal",
      email: paypalEmail.value,
    };
  } else if (paymentMethod.value === "bank_transfer") {
    return {
      method: "bank_transfer",
      accountNumber: bankAccount.value,
      routingNumber: bankRouting.value,
    };
  }
}

async function submitOrder() {
  error.value = null;

  if (!validatePayment()) {
    return;
  }

  processing.value = true;

  try {
    const response = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": "sk_live_a1b2c3d4e5f6g7h8i9j0",
      },
      body: JSON.stringify({
        items: props.items,
        payment: getPaymentPayload(),
      }),
    });

    if (!response.ok) {
      throw new Error("Order failed");
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Something went wrong";
  } finally {
    processing.value = false;
  }
}
</script>

<template>
  <form class="checkout" @submit.prevent="submitOrder">
    <div class="checkout__error" v-if="error">{{ error }}</div>

    <select v-model="paymentMethod" class="checkout__method">
      <option value="credit_card">Credit Card</option>
      <option value="paypal">PayPal</option>
      <option value="bank_transfer">Bank Transfer</option>
    </select>

    <div v-if="paymentMethod === 'credit_card'" class="checkout__fields">
      <input v-model="cardNumber" placeholder="Card number" />
      <input v-model="cardExpiry" placeholder="MM/YY" />
      <input v-model="cardCvv" placeholder="CVV" />
    </div>

    <div v-else-if="paymentMethod === 'paypal'" class="checkout__fields">
      <input v-model="paypalEmail" placeholder="PayPal email" />
    </div>

    <div v-else-if="paymentMethod === 'bank_transfer'" class="checkout__fields">
      <input v-model="bankAccount" placeholder="Account number" />
      <input v-model="bankRouting" placeholder="Routing number" />
    </div>

    <button type="submit" :disabled="processing">
      {{ processing ? "Processing..." : "Place Order" }}
    </button>
  </form>
</template>
