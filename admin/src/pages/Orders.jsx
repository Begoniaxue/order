import React, { useState, useEffect, useRef } from 'react';
import { Table, Button, Tag, Select, Modal, Descriptions, message, Space, Input, Tabs, Badge, Card, Row, Col, Statistic } from 'antd';
import { EyeOutlined, SearchOutlined, BellOutlined, PlayCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import request from '../utils/request';

const { Option } = Select;
const { Search } = Input;
const { TabPane } = Tabs;

function Orders() {
  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [newOrderAlert, setNewOrderAlert] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    loadOrders();
    setupWebSocket();
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    filterOrders();
  }, [activeTab, allOrders]);

  const setupWebSocket = () => {
    try {
      const socket = new WebSocket('ws://localhost:3003');
      
      socket.onopen = () => {
        console.log('WebSocket connected');
      };

      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === 'newOrder') {
          playNotificationSound();
          setNewOrderAlert(true);
          message.info('有新订单！');
          loadOrders();
          setTimeout(() => setNewOrderAlert(false), 5000);
        } else if (data.type === 'orderUpdated') {
          loadOrders();
        }
      };

      socket.onclose = () => {
        console.log('WebSocket disconnected');
      };

      return () => socket.close();
    } catch (error) {
      console.log('WebSocket not available, using polling');
    }
  };

  const playNotificationSound = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => {});
    }
  };

  const loadOrders = async () => {
    try {
      const response = await request.get('/orders');
      const orderList = response.data.orders || response.data;
      setAllOrders(orderList);
    } catch (error) {
      console.error('加载订单失败:', error);
    }
  };

  const filterOrders = () => {
    let filtered = [...allOrders];
    
    if (activeTab !== 'all') {
      filtered = filtered.filter(o => o.status === activeTab);
    }

    if (searchKeyword) {
      filtered = filtered.filter(o => 
        o.orderNumber.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        o.tableNumber.toString().includes(searchKeyword)
      );
    }

    setOrders(filtered);
  };

  const handleSearch = (value) => {
    setSearchKeyword(value);
    setTimeout(filterOrders, 0);
  };

  const handleTabChange = (key) => {
    setActiveTab(key);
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

  const handleCancelOrder = async (id) => {
    Modal.confirm({
      title: '取消订单',
      content: '确定要取消该订单吗？',
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        try {
          await request.post(`/orders/${id}/cancel`, { reason: '商家取消' });
          message.success('订单已取消');
          loadOrders();
        } catch (error) {
          console.error('取消订单失败:', error);
          message.error('取消失败');
        }
      }
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      pending_payment: 'orange',
      pending: 'blue',
      confirmed: 'cyan',
      preparing: 'purple',
      ready: 'gold',
      served: 'green',
      completed: 'green',
      cancelled: 'red',
      refunded: 'red'
    };
    return colors[status] || 'default';
  };

  const getStatusText = (status) => {
    const texts = {
      pending_payment: '待支付',
      pending: '新订单',
      confirmed: '已接单',
      preparing: '制作中',
      ready: '待上餐',
      served: '已上餐',
      completed: '已完成',
      cancelled: '已取消',
      refunded: '已退款'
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

  const getOrderCountByStatus = (status) => {
    return allOrders.filter(o => o.status === status).length;
  };

  const columns = [
    {
      title: '订单编号',
      dataIndex: 'orderNumber',
      key: 'orderNumber',
      render: (text, record) => (
        <Space>
          {record.status === 'pending' && <Badge status="processing" dot />}
          {text}
        </Space>
      ),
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
      render: (status) => (
        <Tag color={getStatusColor(status)}>{getStatusText(status)}</Tag>
      ),
    },
    {
      title: '支付状态',
      dataIndex: 'paymentStatus',
      key: 'paymentStatus',
      render: (status) => (
        <Tag color={getPaymentStatusColor(status)}>{getPaymentStatusText(status)}</Tag>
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
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === 'pending' && (
            <Button
              type="primary"
              size="small"
              icon={<PlayCircleOutlined />}
              onClick={() => handleUpdateStatus(record._id, 'confirmed')}
            >
              接单
            </Button>
          )}
          {record.status === 'confirmed' && (
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record._id, 'preparing')}
            >
              开始制作
            </Button>
          )}
          {record.status === 'preparing' && (
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record._id, 'ready')}
            >
              完成出餐
            </Button>
          )}
          {record.status === 'ready' && (
            <Button
              type="primary"
              size="small"
              onClick={() => handleUpdateStatus(record._id, 'served')}
            >
              确认上餐
            </Button>
          )}
          {record.status === 'served' && (
            <Button
              type="primary"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => handleUpdateStatus(record._id, 'completed')}
            >
              完成
            </Button>
          )}
          {!['completed', 'cancelled', 'refunded'].includes(record.status) && (
            <Button
              type="link"
              size="small"
              danger
              icon={<CloseCircleOutlined />}
              onClick={() => handleCancelOrder(record._id)}
            >
              取消
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="card-header">
        <div className="page-title" style={{ marginBottom: 0, display: 'flex', alignItems: 'center' }}>
          订单管理
          {newOrderAlert && (
            <Badge status="processing" style={{ marginLeft: 10 }}>
              <BellOutlined style={{ color: '#ff6b35' }} />
            </Badge>
          )}
        </div>
        <Search
          placeholder="搜索订单号/桌台号"
          allowClear
          style={{ width: 300 }}
          onSearch={handleSearch}
          onChange={(e) => handleSearch(e.target.value)}
          prefix={<SearchOutlined />}
        />
      </div>

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="待支付"
              value={getOrderCountByStatus('pending_payment')}
              valueStyle={{ color: '#fa8c16' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="新订单"
              value={getOrderCountByStatus('pending')}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="制作中"
              value={getOrderCountByStatus('preparing')}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="待上餐"
              value={getOrderCountByStatus('ready')}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="已完成"
              value={getOrderCountByStatus('completed')}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic
              title="已取消"
              value={getOrderCountByStatus('cancelled')}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Tabs activeKey={activeTab} onChange={handleTabChange}>
        <TabPane tab="全部" key="all" />
        <TabPane tab={`待支付 (${getOrderCountByStatus('pending_payment')})`} key="pending_payment" />
        <TabPane tab={`新订单 (${getOrderCountByStatus('pending')})`} key="pending" />
        <TabPane tab={`已接单 (${getOrderCountByStatus('confirmed')})`} key="confirmed" />
        <TabPane tab={`制作中 (${getOrderCountByStatus('preparing')})`} key="preparing" />
        <TabPane tab={`待上餐 (${getOrderCountByStatus('ready')})`} key="ready" />
        <TabPane tab={`已上餐 (${getOrderCountByStatus('served')})`} key="served" />
        <TabPane tab={`已完成 (${getOrderCountByStatus('completed')})`} key="completed" />
        <TabPane tab={`已取消 (${getOrderCountByStatus('cancelled')})`} key="cancelled" />
      </Tabs>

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
        width={700}
      >
        {currentOrder && (
          <div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="订单编号">{currentOrder.orderNumber}</Descriptions.Item>
              <Descriptions.Item label="桌台">{currentOrder.tableNumber}号桌</Descriptions.Item>
              <Descriptions.Item label="订单金额">¥{currentOrder.totalAmount.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="支付金额">¥{currentOrder.totalAmount.toFixed(2)}</Descriptions.Item>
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
              <Descriptions.Item label="备注" span={2}>{currentOrder.remark || '-'}</Descriptions.Item>
              <Descriptions.Item label="下单时间">{currentOrder.createdAt}</Descriptions.Item>
              {currentOrder.paidAt && (
                <Descriptions.Item label="支付时间">{currentOrder.paidAt}</Descriptions.Item>
              )}
              {currentOrder.cancelledAt && (
                <Descriptions.Item label="取消时间">{currentOrder.cancelledAt}</Descriptions.Item>
              )}
              {currentOrder.cancelledReason && (
                <Descriptions.Item label="取消原因" span={2}>{currentOrder.cancelledReason}</Descriptions.Item>
              )}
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
