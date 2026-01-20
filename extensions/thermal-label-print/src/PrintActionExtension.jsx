import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';

export default async () => {
  render(<Extension />, document.body);
}

function Extension() {
  const { data, query } = shopify;
  const [src, setSrc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch order data when component mounts
  useEffect(() => {
    async function fetchOrderData() {
      if (!data?.selected?.[0]?.id) {
        setError('No order selected');
        setLoading(false);
        return;
      }

      try {
        const orderId = data.selected[0].id;
        
        const result = await query(`
          query GetOrderForLabel($id: ID!) {
            order(id: $id) {
              id
              name
              createdAt
              shippingAddress {
                name
                firstName
              }
              billingAddress {
                name
                firstName
              }
              customer {
                firstName
                displayName
              }
            }
          }
        `, {
          variables: { id: orderId }
        });

        if (result.errors) {
          setError(`Error: ${result.errors.map(e => e.message).join(', ')}`);
          setLoading(false);
          return;
        }
        
        if (!result.data?.order) {
          setError('Order not found');
          setLoading(false);
          return;
        }

        const orderData = result.data.order;
        
        // Backend URL hosted on Coolify
        const BACKEND_URL = 'https://w4go0s04kw8000kw0gooowo0.hosting.adpit.space';

        // Get first name with fallbacks: shipping → customer → billing → default
        const firstName = orderData.shippingAddress?.firstName || 
                          orderData.shippingAddress?.name?.split(' ')[0] ||
                          orderData.customer?.firstName ||
                          orderData.customer?.displayName?.split(' ')[0] ||
                          orderData.billingAddress?.firstName || 
                          orderData.billingAddress?.name?.split(' ')[0] ||
                          'Customer';

        // Build the print URL
        const params = new URLSearchParams();
        params.set('firstName', firstName);
        params.set('orderName', orderData.name || '');
        params.set('orderDate', orderData.createdAt || '');

        const printUrl = `${BACKEND_URL}/print?${params.toString()}`;
        setSrc(printUrl);
        setLoading(false);

      } catch (err) {
        setError(`Error: ${err.message || 'Unknown error'}`);
        setLoading(false);
      }
    }

    fetchOrderData();
  }, [data?.selected]);

  if (loading) {
    return (
      <s-admin-print-action>
        <s-spinner />
      </s-admin-print-action>
    );
  }

  if (error) {
    return (
      <s-admin-print-action>
        <s-text>{error}</s-text>
      </s-admin-print-action>
    );
  }

  return <s-admin-print-action src={src} />;
}
