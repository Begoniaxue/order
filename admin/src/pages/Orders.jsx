import React, { useState, useEffect } from 'react';
import { Table, Button, Tag, Select, Modal, Descriptions, message, Space } from 'antd';
import { EyeOutlined } from '@ant-design/icons';
import request from '../utils/request';

const { Option } = Select;

function Orders() {
  const [orders, setOrders] = useState([]);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadOrders();
  }, [statusFilter]);

  const loadOrders = async () => {
    try {
      const url = statusFilter ? `/orders?status=${statusFilter}` : '/orders';
      const response = await request.get(url);
      setOrders(response.data);
    } catch (error) {
      console.error('加载订单失败:', error);
    }
  };

  const handleViewDetail = (record) => {
    setCurrentOrder(record);
    setDetailVisible(true);
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await request.put(`/orders/${id}/status`, { status });
      message.success('状态已更新');
      loadOrders();
    } catch (error) {
      console.error('更新状态失败:', error);
    }
  };

  const handleUpdatePaymentStatus = async (id, paymentStatus) => {
    try {
      await request.put(`/orders/${id}/payment`, { paymentStatus });
      message.success('支付状态已更新');
      loadOrders();
    } catch (error) {
      console.error('更新支付状态失败:', error);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'orange',
      confirmed: 'blue',
      preparing: 'purple',
      ready: 'cyan',
      completed: 'green',
      cancelled: 'red',
    };
    return colors[status] || 'default';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: '待确认',
      confirmed: '已确认',
      preparing: '制作中',
      ready: '已就绪',
      completed: '已完成',
      cancelled: '已取消',
    };
    return texts[status] || status;
  };

  const getPaymentStatusColor = (status) => {
    const colors = {
      unpaid: 'orange',
      paid: 'green',
      refunded: 'red',
    };
    return colors[status] || 'default';
  };

  const getPaymentStatusText = (status) => {
    const texts = {
      unpaid: '未支付',
      paid: '已支付',
      refunded: '已退款',
    };
    return texts[status] || status;
  };

  const columns = [
    {
      title: '订单编号',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
    },
    {
      title: '桌台',
      dataIndex: 'tableNumber',
      key: 'tableNumber',
      render: (text) => `${text}号桌`,
    },
    {
      title: '菜品数量',
      key: 'itemCount',
      render: (_, record) => record.items?.length || 0,
    },
    {
      title: '订单金额',
      dataIndex: 'totalAmount',
      key: 'totalAmount',
      render: (text) => <span style={{ color: '#ff6b35', fontWeight: 'bold' }}>¥{text.toFixed(2)}</span>,
    },
    {
      title: '订单状态',
      dataIndex: 'status',
      key: 'status',
      render: (status, record) => (
        <Select
          value={status}
          style={{ width: 120 }}
          onChange={(value) => handleUpdateStatus(record._id, value)}
        >
          <Option value="pending">待确认</Option>
          <Option value="confirmed">已确认</Option>
          <Option value="preparing">制作中</Option>
          <Option value="ready">已就绪</Option>
          <Option value="completed">已完成</Option>
          <Option value="cancelled">已取消</Option>
        </Select>
      ),
    },
    {
      title: '支付状态',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      render: (status, record) => (
        <Select
          value={status}
          style={{ width: 100 }}
          onChange={(value) => handleUpdatePaymentStatus(record._id, value)}
        >
          <Option value="unpaid">未支付</Option>
          <Option value="paid">已支付</Option>
          <Option value="refunded">已退款</Option>
        </Select>
      ),
    },
    {
      title: '下单时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => handleViewDetail(record)}
        >
          详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0 }}>订单管理</div>
        <Select
          placeholder="筛选状态"
          style={{ width: 150 }}
          allowClear
          value={statusFilter || undefined}
          onChange={setStatusFilter}
        >
          <Option value="pending">待确认</Option>
          <Option value="confirmed">已确认</Option>
          <Option value="preparing">制作中</Option>
          <Option value="ready">已就绪</Option>
          <Option value="completed">已完成</Option>
          <Option value="cancelled">已取消</Option>
        </Select>
      </div>

      <Table
        columns={columns}
        dataSource={orders}
        rowKey="_id"
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="订单详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>
            关闭
          </Button>,
        ]}
        width={600}
      >
        {currentOrder && (
          <div>
            <Descriptions column={1} bordered size="small">
              <Descriptions.Item label="订单编号">{currentOrder.orderNumber}</Descriptions.Item>
              <Descriptions.Item label="桌台">{currentOrder.tableNumber}号桌</Descriptions.Item>
              <Descriptions.Item label="订单金额">¥{currentOrder.totalAmount.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="订单状态">
                <Tag color={getStatusColor(currentOrder.status)}>
                  {getStatusText(currentOrder.status)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="支付状态">
                <Tag color={getPaymentStatusColor(currentOrder.paymentStatus)}>
                  {getPaymentStatusText(currentOrder.paymentStatus)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="备注">{currentOrder.remark || '-'}</Descriptions.Item>
              <Descriptions.Item label="下单时间">{currentOrder.createdAt}</Descriptions.Item>
            </Descriptions>

            <div style={{ marginTop: 24 }}>
              <h4 style={{ marginBottom: 16 }}>菜品清单</h4>
              <Table
                dataSource={currentOrder.items}
                rowKey="dishId"
                pagination={false}
                size="small"
                columns={[
                  { title: '菜品名称', dataIndex: 'dishName', key: 'dishName' },
                  { title: '规格', dataIndex: 'specName', key: 'specName' },
                  { title: '单价', dataIndex: 'price', key: 'price', render: (v) => `¥${v.toFixed(2)}` },
                  { title: '数量', dataIndex: 'quantity', key: 'quantity' },
                  { title: '小计', dataIndex: 'subtotal', key: 'subtotal', render: (v) => `¥${v.toFixed(2)}` },
                ]}
              />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Orders;
